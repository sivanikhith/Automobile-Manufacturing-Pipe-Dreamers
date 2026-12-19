
import pandas as pd

from config import (
    s3,
    BUCKET,
    list_keys,
    discover_s3_days
)

total_files = 0
total_raw = 0
total_clean = 0

days = discover_s3_days("Bronze")

if not days:
    raise ValueError("No Bronze data found")

print("Discovered Bronze days:", days)

for day in days:

    print(f"\nProcessing Day {day}")

    files = [
        key
        for key in list_keys(f"Bronze/day{day}/")
        if key.endswith(".csv")
    ]

    for key in files:

        filename = key.split("/")[-1]

        response = s3.get_object(
            Bucket=BUCKET,
            Key=key
        )

        df = pd.read_csv(
            response["Body"],
            dtype=str,
            keep_default_na=False
        )

        original_count = len(df)

        # Standardize column names
        df.columns = (
            df.columns.str.strip()
            .str.lower()
            .str.replace(" ", "_")
        )

        # Remove extra spaces
        for col in df.columns:

            df[col] = df[col].str.strip()

        # Standardize VIN
        if "vin" in df.columns:

            df["vin"] = df["vin"].str.upper()

        # Standardize CDC operations
        if "operation" in df.columns:

            df["operation"] = (
                df["operation"].str.upper()
            )

        # Remove exact snapshot duplicates
        if (
            day == 1
            and "cdc" not in filename
            and "operation" not in df.columns
        ):

            df = df.drop_duplicates()

        cleaned_count = len(df)

        s3.put_object(
            Bucket=BUCKET,
            Key=f"Silver/day{day}/{filename}",
            Body=df.to_csv(index=False).encode("utf-8"),
            ContentType="text/csv"
        )

        total_files += 1
        total_raw += original_count
        total_clean += cleaned_count

        print("\nFile:", filename)
        print("Raw rows:", original_count)
        print("Cleaned rows:", cleaned_count)
        print("Duplicates removed:",
              original_count - cleaned_count)

print("\nTotal files:", total_files)
print("Total raw rows:", total_raw)
print("Total cleaned rows:", total_clean)
print("Dynamic Silver cleaning completed!")
