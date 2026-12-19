
import duckdb
import pandas as pd
import subprocess
import sys
from pathlib import Path

from config import (
    s3,
    BUCKET,
    list_keys,
    discover_s3_days
)

# =====================================
# 1. REBUILD DAY 1 BASELINE
# =====================================

root = Path(__file__).parent

subprocess.run(
    [sys.executable, str(root / "facts.py")],
    cwd=root,
    check=True
)

con = duckdb.connect(
    str(root / "car_manufacturing.duckdb")
)

days = sorted(
    discover_s3_days("SilverValidated")
)

print("Discovered batches:", days)

report = []

# =====================================
# 2. READ CSV FROM S3
# =====================================

def read_csv(key):

    response = s3.get_object(
        Bucket=BUCKET,
        Key=key
    )

    return pd.read_csv(response["Body"])


# =====================================
# 3. UPLOAD TABLE TO S3
# =====================================

def upload_table(table, key):

    df = con.execute(
        f"SELECT * FROM {table}"
    ).df()

    s3.put_object(
        Bucket=BUCKET,
        Key=key,
        Body=df.to_csv(index=False).encode("utf-8"),
        ContentType="text/csv"
    )

    print("Uploaded:", key)


# =====================================
# 4. APPLY CDC OPERATIONS
# =====================================

def apply_cdc(df, table, keys, day):

    df["change_timestamp"] = pd.to_datetime(
        df["change_timestamp"],
        errors="raise"
    )

    df["operation"] = (
        df["operation"]
        .str.strip()
        .str.upper()
    )

    # Process changes in chronological order
    df = df.sort_values(
        "change_timestamp",
        kind="stable"
    )

    inserted = 0
    updated = 0
    deleted = 0

    before = con.execute(
        f"SELECT COUNT(*) FROM {table}"
    ).fetchall()[0][0]

    for _, row in df.iterrows():

        operation = row["operation"]

        condition = " AND ".join(
            f"{key} = ?" for key in keys
        )

        values = [row[key] for key in keys]

        # Check whether business key exists
        exists = con.execute(
            f"""
            SELECT COUNT(*)
            FROM {table}
            WHERE {condition}
            """,
            values
        ).fetchall()[0][0]

        # =================================
        # DELETE OPERATION
        # =================================

        if operation == "DELETE":

            if exists != 1:
                raise ValueError(
                    f"DELETE key not found or duplicated: {values}"
                )

            con.execute(
                f"DELETE FROM {table} WHERE {condition}",
                values
            ).fetchall()

            deleted += 1

            print("DELETE:", table, values)

            continue

        # Validate operation

        if operation not in ("INSERT", "UPDATE"):

            raise ValueError(
                f"Unknown operation: {operation}"
            )

        if operation == "INSERT" and exists:

            raise ValueError(
                f"Duplicate INSERT: {values}"
            )

        if operation == "UPDATE" and exists != 1:

            raise ValueError(
                f"UPDATE key not found or duplicated: {values}"
            )

        # Register incoming record

        record = pd.DataFrame([row.to_dict()])

        con.register("incoming", record)

        # =================================
        # PRODUCTION FACT MAPPING
        # =================================

        if table == "fact_production":

            query = """
                SELECT
                    i.production_order_id,
                    i.vin,
                    i.plant_code,
                    v.vehicle_key,
                    p.plant_key,
                    d.date_key,
                    f.defect_key,

                    CAST(i.completion_date AS DATE)
                        AS completion_date,

                    i.units_produced,
                    i.actual_hours,
                    i.rework_hours,
                    i.defect_count,
                    i.primary_defect_code,
                    i.first_pass_flag,
                    i.batch_id

                FROM incoming i

                LEFT JOIN dim_vehicle v
                    ON i.vin = v.vin

                LEFT JOIN dim_plant p
                    ON i.plant_code = p.plant_code

                LEFT JOIN dim_date d
                    ON CAST(i.completion_date AS DATE)
                    = CAST(d.full_date AS DATE)

                LEFT JOIN dim_defect f
                    ON UPPER(TRIM(i.primary_defect_code))
                    = f.defect_code
            """

        # =================================
        # SALES FACT MAPPING
        # =================================

        else:

            query = """
                SELECT
                    i.invoice_id,
                    i.invoice_line_no,
                    i.vin,
                    i.dealer_code,
                    v.vehicle_key,
                    dl.dealer_key,
                    d.date_key,

                    CAST(i.invoice_date AS DATE)
                        AS invoice_date,

                    i.units_sold,
                    i.gross_amount,
                    i.discount_amount,
                    i.net_sales_amount,
                    i.currency,
                    i.batch_id

                FROM incoming i

                LEFT JOIN dim_vehicle v
                    ON i.vin = v.vin

                LEFT JOIN dim_dealer dl
                    ON i.dealer_code = dl.dealer_code

                LEFT JOIN dim_date d
                    ON CAST(i.invoice_date AS DATE)
                    = CAST(d.full_date AS DATE)
            """

        mapped = con.execute(query).df()

        con.unregister("incoming")

        # =================================
        # VALIDATE DIMENSION MAPPING
        # =================================

        key_columns = [
            col for col in mapped.columns
            if col.endswith("_key")
        ]

        if (
            len(mapped) != 1
            or mapped[key_columns].isna().any().any()
        ):

            raise ValueError(
                f"Invalid dimension mapping: {values}"
            )

        # =================================
        # UPDATE OPERATION
        # =================================

        if operation == "UPDATE":

            con.execute(
                f"DELETE FROM {table} WHERE {condition}",
                values
            ).fetchall()

            updated += 1

        else:

            inserted += 1

        # =================================
        # INSERT MAPPED RECORD
        # =================================

        con.register("mapped_record", mapped)

        con.execute(
            f"""
            INSERT INTO {table} BY NAME
            SELECT * FROM mapped_record
            """
        ).fetchall()

        con.unregister("mapped_record")

        print(operation + ":", table, values)

    # =====================================
    # RECONCILIATION
    # =====================================

    after = con.execute(
        f"SELECT COUNT(*) FROM {table}"
    ).fetchall()[0][0]

    expected = before + inserted - deleted

    if after != expected:

        raise ValueError(
            f"CDC reconciliation failed for {table}"
        )

    report.append({
        "day": day,
        "table": table,
        "before": before,
        "inserted": inserted,
        "updated": updated,
        "deleted": deleted,
        "after": after
    })

    print("\nTable:", table)
    print("Before:", before)
    print("Inserted:", inserted)
    print("Updated:", updated)
    print("Deleted:", deleted)
    print("After:", after)
    print("Reconciliation: PASSED")


# =====================================
# 5. DYNAMIC N-DAY CDC PROCESSING
# =====================================

for day in days:

    if day <= 1:
        continue

    print("\n" + "=" * 50)
    print("PROCESSING DAY", day)
    print("=" * 50)

    con.execute(
        "BEGIN TRANSACTION"
    ).fetchall()

    try:

        for key in sorted(list_keys(
            f"SilverValidated/day{day}/"
        )):

            filename = key.split("/")[-1]

            if not filename.endswith(".csv"):
                continue

            # Production incremental files

            if filename.startswith("fact_production"):

                apply_cdc(
                    read_csv(key),
                    "fact_production",
                    ["production_order_id", "vin"],
                    day
                )

            # Sales incremental files

            elif filename.startswith("fact_sales"):

                apply_cdc(
                    read_csv(key),
                    "fact_sales",
                    ["invoice_id", "invoice_line_no"],
                    day
                )

        con.execute("COMMIT").fetchall()

    except Exception:

        con.execute("ROLLBACK").fetchall()

        print(f"Day {day} processing failed.")

        raise

    # Upload daily Gold snapshots

    for table in [
        "fact_production",
        "fact_sales"
    ]:

        upload_table(
            table,
            f"Gold/day{day}/facts/{table}.csv"
        )


# =====================================
# 6. UPLOAD FINAL GOLD TABLES
# =====================================

for table in [
    "fact_production",
    "fact_sales"
]:

    upload_table(
        table,
        f"Gold/facts/{table}.csv"
    )


# =====================================
# 7. GENERATE CDC REPORT
# =====================================

report_df = pd.DataFrame(
    report,
    columns=[
        "day",
        "table",
        "before",
        "inserted",
        "updated",
        "deleted",
        "after"
    ]
)

report_df.to_csv(
    root / "cdc_report.csv",
    index=False
)

s3.put_object(
    Bucket=BUCKET,
    Key="Reports/cdc_report.csv",
    Body=report_df.to_csv(index=False).encode("utf-8"),
    ContentType="text/csv"
)

print("\n" + "=" * 50)
print("CDC RECONCILIATION REPORT")
print("=" * 50)

print(report_df.to_string(index=False))


# =====================================
# 8. FINAL GOLD COUNTS
# =====================================

print("\nFINAL GOLD COUNTS")

for table in [
    "fact_production",
    "fact_sales"
]:

    count = con.execute(
        f"SELECT COUNT(*) FROM {table}"
    ).fetchall()[0][0]

    print(table, ":", count)

con.close()

print("\n" + "=" * 50)
print("CDC PROCESSING COMPLETED SUCCESSFULLY!")
print("=" * 50)
