
import duckdb

from config import s3, BUCKET

con = duckdb.connect("car_manufacturing.duckdb")

# =====================================
# 1. PRODUCTION FACT TABLE
# =====================================

con.execute("""
    CREATE OR REPLACE TABLE fact_production AS
    SELECT
        p.production_order_id,
        p.vin,
        p.plant_code,
        v.vehicle_key,
        pl.plant_key,
        d.date_key,
        df.defect_key,

        CAST(
            p.actual_completion AS DATE
        ) AS completion_date,

        p.units_produced,
        CAST(p.actual_hours AS DOUBLE)
            AS actual_hours,

        CAST(NULL AS DOUBLE)
            AS rework_hours,

        CAST(NULL AS INTEGER)
            AS defect_count,

        'UNKNOWN' AS primary_defect_code,

        CAST(NULL AS INTEGER)
            AS first_pass_flag,

        'DAY1' AS batch_id

    FROM production_orders_cdc p

    LEFT JOIN dim_vehicle v
        ON p.vin = v.vin

    LEFT JOIN dim_plant pl
        ON p.plant_code = pl.plant_code

    LEFT JOIN dim_date d
        ON CAST(p.actual_completion AS DATE)
        = CAST(d.full_date AS DATE)

    LEFT JOIN dim_defect df
        ON df.defect_code = 'UNKNOWN'

    WHERE LOWER(p.status) = 'completed'
""")

# =====================================
# 2. SALES FACT TABLE
# =====================================

con.execute("""
    CREATE OR REPLACE TABLE fact_sales AS
    SELECT
        s.invoice_id,
        s.invoice_line_no,
        s.vin,
        s.dealer_code,
        v.vehicle_key,
        dl.dealer_key,
        d.date_key,

        CAST(s.invoice_date AS DATE)
            AS invoice_date,

        s.quantity AS units_sold,

        CAST(
            s.gross_sales_amount AS DECIMAL(18,2)
        ) AS gross_amount,

        CAST(
            s.discount_amount AS DECIMAL(18,2)
        ) AS discount_amount,

        CAST(
            s.net_sales_amount AS DECIMAL(18,2)
        ) AS net_sales_amount,

        s.currency,

        'DAY1' AS batch_id

    FROM dealer_sales s

    LEFT JOIN dim_vehicle v
        ON s.vin = v.vin

    LEFT JOIN dim_dealer dl
        ON s.dealer_code = dl.dealer_code

    LEFT JOIN dim_date d
        ON CAST(s.invoice_date AS DATE)
        = CAST(d.full_date AS DATE)
""")

# =====================================
# 3. VERIFY FACT TABLES
# =====================================

print("\nGOLD FACT TABLES - DAY 1")
print("=" * 45)

tables = [
    "fact_production",
    "fact_sales"
]

for table in tables:

    df = con.execute(
        f"SELECT * FROM {table}"
    ).df()

    print("\nTable:", table)
    print("Total rows:", len(df))

    # Upload Day 1 baseline to S3
    s3.put_object(
        Bucket=BUCKET,
        Key=f"Gold/day1/facts/{table}.csv",
        Body=df.to_csv(index=False).encode("utf-8"),
        ContentType="text/csv"
    )

    print("Uploaded to S3 successfully")

# Check dimension key mappings

checks = {
    "fact_production": [
        "vehicle_key",
        "plant_key",
        "date_key",
        "defect_key"
    ],
    "fact_sales": [
        "vehicle_key",
        "dealer_key",
        "date_key"
    ]
}

print("\nDIMENSION KEY VALIDATION")

for table, columns in checks.items():

    for column in columns:

        count = con.execute(
            f"""
            SELECT COUNT(*)
            FROM {table}
            WHERE {column} IS NULL
            """
        ).fetchone()[0]

        print(table, column, "Missing:", count)

        if count > 0:
            raise ValueError(
                f"Missing dimension keys: {table}.{column}"
            )

con.close()

print("\nDay 1 Gold facts created successfully!")
