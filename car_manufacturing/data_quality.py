import pandas as pd
import numpy as np

from config import (
    s3,
    BUCKET,
    VIN_PATTERN,
    discover_s3_days,
    list_keys
)

bucket = BUCKET
# Read CSV from S3
def read_csv(key):

    response = s3.get_object(
        Bucket=bucket,
        Key=key
    )

    return pd.read_csv(
        response["Body"],
        dtype=str,
        keep_default_na=False
    )


# Upload CSV to S3
def upload_csv(df, key):

    s3.put_object(
        Bucket=bucket,
        Key=key,
        Body=df.to_csv(index=False).encode("utf-8"),
        ContentType="text/csv"
    )


# Load master data for reference validation
masters = {
    "vin": set(read_csv(
        "Silver/day1/vehicle_master.csv"
    )["vin"]),

    "plant_code": set(read_csv(
        "Silver/day1/plant_master.csv"
    )["plant_code"]),

    "dealer_code": set(read_csv(
        "Silver/day1/dealer_master.csv"
    )["dealer_code"]),

    "model_code": set(read_csv(
        "Silver/day1/model_catalog.csv"
    )["model_code"])
}

calendar_dates = set(read_csv(
    "Silver/day1/calendar.csv"
)["full_date"])

report = []

date_columns = [
    "full_date",
    "invoice_date",
    "completion_date",
    "planned_start",
    "planned_completion",
    "actual_start",
    "actual_completion",
    "change_timestamp"
]

numeric_columns = [
    "date_key", "day", "month",
    "quarter", "year", "week",
    "model_year", "invoice_line_no",
    "quantity", "units_sold",
    "units_produced", "standard_hours",
    "actual_hours", "rework_hours",
    "defect_count", "gross_amount",
    "gross_sales_amount", "discount_amount",
    "net_sales_amount", "daily_capacity_units",
    "first_pass_flag"
]

optional_columns = [
    "actual_completion",
    "actual_hours"
]

# Process all three days
for day in discover_s3_days("Silver"):

    for key in list_keys(f"Silver/day{day}/"):

        if not key.endswith(".csv"):
            continue

        filename = key.split("/")[-1]
        df = read_csv(key)

        errors = pd.Series(
            "", index=df.index, dtype=str
        )

        # Record validation errors
        def flag(mask, reason):

            mask = mask.fillna(False)

            errors.loc[mask] = (
                errors.loc[mask] + reason + "; "
            )

        # 1. Mandatory field validation
        for col in df.columns:

            if col not in optional_columns:

                flag(
                    df[col].str.strip().eq(""),
                    f"Missing {col}"
                )

        # 2. Synthetic VIN validation
        if "vin" in df.columns:

            flag(
                ~df["vin"].str.fullmatch(
                    VIN_PATTERN
                ),
                "Invalid synthetic VIN"
            )

        # 3. Foreign key validation
        for col, valid_values in masters.items():

            if col in df.columns:

                flag(
                    ~df[col].isin(valid_values),
                    f"Unknown {col}"
                )

        # 4. Date validation
        for col in date_columns:

            if col in df.columns:

                parsed = pd.to_datetime(
                    df[col],
                    errors="coerce",
                    format="mixed"
                )

                flag(
                    df[col].ne("") & parsed.isna(),
                    f"Invalid {col}"
                )

        # Check transaction dates against calendar
        for col in ["invoice_date", "completion_date"]:

            if col in df.columns:

                flag(
                    ~df[col].isin(calendar_dates),
                    f"Date not in calendar: {col}"
                )

        # 5. Numeric validation
        for col in numeric_columns:

            if col in df.columns:

                values = pd.to_numeric(
                    df[col],
                    errors="coerce"
                )

                flag(
                    df[col].ne("") &
                    (
                        values.isna() |
                        ~np.isfinite(values) |
                        values.lt(0)
                    ),
                    f"Invalid numeric value: {col}"
                )

        # 6. Completed production validation
        if "status" in df.columns:

            completed = (
                df["status"].str.lower()
                .eq("completed")
            )

            for col in optional_columns:

                if col in df.columns:

                    flag(
                        completed & df[col].eq(""),
                        f"Completed order missing {col}"
                    )

        # Incremental production requires actual hours
        if day > 1 and "actual_hours" in df.columns:

            flag(
                df["actual_hours"].eq(""),
                "Missing actual hours"
            )

        # 7. CDC operation validation
        if "operation" in df.columns:

            df["operation"] = (
                df["operation"].str.upper()
            )

            flag(
                ~df["operation"].isin(
                    ["INSERT", "UPDATE", "DELETE"]
                ),
                "Invalid CDC operation"
            )

            flag(
                df["batch_id"].ne(f"DAY{day}"),
                "Incorrect batch ID"
            )

        # 8. Sales amount validation
        gross_col = None

        if "gross_amount" in df.columns:
            gross_col = "gross_amount"

        elif "gross_sales_amount" in df.columns:
            gross_col = "gross_sales_amount"

        if gross_col:

            gross = pd.to_numeric(
                df[gross_col], errors="coerce"
            )

            discount = pd.to_numeric(
                df["discount_amount"],
                errors="coerce"
            )

            net = pd.to_numeric(
                df["net_sales_amount"],
                errors="coerce"
            )

            flag(
                (gross - discount - net)
                .abs().gt(0.01),
                "Sales amount mismatch"
            )

        # 9. First pass flag validation
        if "first_pass_flag" in df.columns:

            flag(
                ~df["first_pass_flag"].isin(
                    ["0", "1"]
                ),
                "Invalid first pass flag"
            )

        # 10. Business key validation
        keys = []

        if "production_order_id" in df.columns:
            keys = ["production_order_id", "vin"]

        elif "invoice_id" in df.columns:
            keys = ["invoice_id", "invoice_line_no"]

        else:

            master_keys = {
                "calendar.csv": ["date_key"],
                "dealer_master.csv": ["dealer_code"],
                "plant_master.csv": ["plant_code"],
                "model_catalog.csv": ["model_code"],
                "vehicle_master.csv": ["vin"]
            }

            keys = master_keys.get(filename, [])

        # Day 1 keys must be unique
        # CDC events are preserved for Gold merging
        if keys and day == 1:

            flag(
                df.duplicated(
                    subset=keys,
                    keep=False
                ),
                "Duplicate business key"
            )

        # Separate valid and invalid records
        valid = df[errors.eq("")].copy()

        invalid = df[errors.ne("")].copy()

        invalid["error_reason"] = errors.loc[
            invalid.index
        ].str.rstrip("; ")

        # Upload validated Silver data
        upload_csv(
            valid,
            f"SilverValidated/day{day}/{filename}"
        )

        # Upload rejected records
        upload_csv(
            invalid,
            f"Quarantine/day{day}/{filename}"
        )

        report.append({
            "day": day,
            "file": filename,
            "total_rows": len(df),
            "valid_rows": len(valid),
            "invalid_rows": len(invalid),
            "quality_percentage": round(
                len(valid) / max(len(df), 1) * 100,
                2
            )
        })

        print("\nFile:", filename)
        print("Total rows:", len(df))
        print("Valid rows:", len(valid))
        print("Invalid rows:", len(invalid))


# Generate data quality report
report_df = pd.DataFrame(report)

upload_csv(
    report_df,
    "Reports/data_quality_report.csv"
)

report_df.to_csv(
    "data_quality_report.csv",
    index=False
)

print("\n============================")
print("DATA QUALITY SUMMARY")
print("============================")

print(report_df.to_string(index=False))

print("\nTotal records:",
      report_df["total_rows"].sum())

print("Valid records:",
      report_df["valid_rows"].sum())

print("Invalid records:",
      report_df["invalid_rows"].sum())

print("\nData quality validation completed!")
