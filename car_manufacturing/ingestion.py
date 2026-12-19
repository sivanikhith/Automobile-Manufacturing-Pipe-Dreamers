
from config import (
    s3,
    BUCKET,
    discover_local_days
)

total = 0

days = discover_local_days()

if not days:
    raise FileNotFoundError(
        "No source day folders found"
    )

print("Discovered days:",
      [day for day, folder in days])

for day, folder in days:

    print(f"\nProcessing Day {day}")

    files = sorted(folder.glob("*.csv"))

    if not files:

        print("No CSV files found")
        continue

    for file in files:

        key = f"Bronze/day{day}/{file.name}"

        s3.upload_file(
            str(file),
            BUCKET,
            key
        )

        print("Uploaded:", key)

        total += 1

print("\nTotal files uploaded:", total)
print("Dynamic Bronze ingestion completed!")
