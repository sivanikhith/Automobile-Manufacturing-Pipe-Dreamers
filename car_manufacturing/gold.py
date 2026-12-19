
import duckdb
import pandas as pd

from config import (
    s3,
    BUCKET,
    list_keys,
    discover_s3_days
)

# Connect to DuckDB
con = duckdb.connect("car_manufacturing.duckdb")

# Discover all validated batches
days = discover_s3_days("SilverValidated")

print("Available batches:", days)

if 1 not in days:
    raise ValueError("Day 1 base data is missing")

# Read validated data from S3
def read_csv(key):

    response = s3.get_object(
        Bucket=BUCKET,
        Key=key
    )

    return pd.read_csv(response["Body"])

# Load Day 1 source tables
for key in list_keys("SilverValidated/day1/"):

    if not key.endswith(".csv"):
        continue

    table = key.split("/")[-1].replace(".csv", "")

    df = read_csv(key)

    con.register("source_data", df)

    con.execute(
        f'CREATE OR REPLACE TABLE "{table}" '
        'AS SELECT * FROM source_data'
    )

    con.unregister("source_data")

    print("Loaded:", table, "| Rows:", len(df))

print("\nAvailable DuckDB tables:")

print(con.execute("SHOW TABLES").df())

con.close()

print("\nGold database initialized successfully!")
