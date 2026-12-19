
import pandas as pd
from pathlib import Path

source = (
    Path(__file__).parent
    / "Car Manufacturing Use cases"
)

for day in [1, 2, 3]:

    folder = source / f"Source Files Day {day}"

    print(f"\n========== DAY {day} ==========")

    for file in sorted(folder.glob("*.csv")):

        df = pd.read_csv(file)

        print("\nFile:", file.name)
        print("Total rows:", len(df))
        print("Columns:", df.columns.tolist())

        print("\nData types:")
        print(df.dtypes)

        print("\nMissing values:")
        print(df.isnull().sum())

        print("\nSample records:")
        print(df.head(2).to_string(index=False))

    # Read incremental processing instructions
    for file in folder.glob("*.txt"):

        print("\nInstructions:", file.name)
        print(file.read_text(encoding="utf-8-sig"))
