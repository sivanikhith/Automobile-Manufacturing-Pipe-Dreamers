import duckdb

con = duckdb.connect(
    "car_manufacturing.duckdb",
    read_only=True
)

tables = [
    "dim_date",
    "dim_vehicle",
    "dim_plant",
    "dim_dealer",
    "dim_defect",
    "fact_production",
    "fact_sales"
]

for table in tables:
    print("\n" + "=" * 40)
    print(table.upper())
    print("=" * 40)

    df = con.execute(f"DESCRIBE {table}").df()

    print(
        df[["column_name", "column_type"]]
        .to_string(index=False)
    )

con.close()