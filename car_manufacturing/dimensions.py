
import duckdb
import pandas as pd

from config import (
    s3,
    BUCKET,
    list_keys,
    discover_s3_days
)

con = duckdb.connect("car_manufacturing.duckdb")

# 1. Date dimension
con.execute("""
    CREATE OR REPLACE TABLE dim_date AS
    SELECT * FROM calendar
""")

# 2. Plant dimension
con.execute("""
    CREATE OR REPLACE TABLE dim_plant AS
    SELECT
        ROW_NUMBER() OVER (
            ORDER BY plant_code
        ) AS plant_key,
        *
    FROM plant_master
""")

# 3. Dealer dimension
con.execute("""
    CREATE OR REPLACE TABLE dim_dealer AS
    SELECT
        ROW_NUMBER() OVER (
            ORDER BY dealer_code
        ) AS dealer_key,
        *
    FROM dealer_master
""")

# 4. Vehicle dimension
con.execute("""
    CREATE OR REPLACE TABLE dim_vehicle AS
    SELECT
        ROW_NUMBER() OVER (
            ORDER BY v.vin
        ) AS vehicle_key,
        v.vin,
        v.model_code,
        m.model_name,
        m.body_type,
        v.variant,
        v.engine_type,
        v.fuel_type,
        v.model_year
    FROM vehicle_master v
    LEFT JOIN model_catalog m
        ON v.model_code = m.model_code
""")

# 5. Defect dimension
# Discover defect codes from incremental batches

defect_codes = {"NONE", "UNKNOWN"}

for day in discover_s3_days("SilverValidated"):

    for key in list_keys(
        f"SilverValidated/day{day}/"
    ):

        if not key.endswith(".csv"):
            continue

        response = s3.get_object(
            Bucket=BUCKET,
            Key=key
        )

        df = pd.read_csv(response["Body"])

        if "primary_defect_code" in df.columns:

            defect_codes.update(
                df["primary_defect_code"]
                .dropna()
                .astype(str)
                .str.strip()
                .str.upper()
            )

defects = pd.DataFrame({
    "defect_code": sorted(defect_codes)
})

defects["defect_name"] = defects[
    "defect_code"
].replace({
    "NONE": "No Defect",
    "UNKNOWN": "Unknown",
    "PAINT": "Paint Defect"
})

con.register("defect_source", defects)

con.execute("""
    CREATE OR REPLACE TABLE dim_defect AS
    SELECT
        ROW_NUMBER() OVER (
            ORDER BY defect_code
        ) AS defect_key,
        *
    FROM defect_source
""")

con.unregister("defect_source")

# Export dimension tables to AWS S3

tables = [
    "dim_date",
    "dim_plant",
    "dim_dealer",
    "dim_vehicle",
    "dim_defect"
]

print("\nGOLD DIMENSION TABLES")
print("=" * 45)

for table in tables:

    df = con.execute(
        f"SELECT * FROM {table}"
    ).df()

    s3.put_object(
        Bucket=BUCKET,
        Key=f"Gold/dimensions/{table}.csv",
        Body=df.to_csv(index=False).encode("utf-8"),
        ContentType="text/csv"
    )

    print(table, "| Rows:", len(df))
    print("Uploaded to S3 successfully")

con.close()

print("\nAll Gold dimensions created successfully!")
