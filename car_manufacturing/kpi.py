
import duckdb
from pathlib import Path

from config import s3, BUCKET

root = Path(__file__).parent

con = duckdb.connect(
    str(root / "car_manufacturing.duckdb")
)

# =====================================
# 1. MANUFACTURING KPIs
# =====================================

production_kpis = con.execute("""
    SELECT
        COUNT(*) AS production_records,

        SUM(units_produced)
            AS total_units_produced,

        ROUND(SUM(actual_hours), 2)
            AS total_production_hours,

        ROUND(AVG(actual_hours), 2)
            AS avg_production_hours,

        ROUND(SUM(rework_hours), 2)
            AS total_rework_hours,

        SUM(defect_count)
            AS total_defects,

        COUNT(defect_count)
            AS quality_known_records,

        COUNT(*) - COUNT(defect_count)
            AS quality_unknown_records,

        ROUND(
            100.0 * AVG(first_pass_flag),
            2
        ) AS first_pass_yield_pct,

        ROUND(
            100.0 *
            COUNT(*) FILTER (
                WHERE defect_count > 0
            ) /
            NULLIF(COUNT(defect_count), 0),
            2
        ) AS defective_record_rate_pct

    FROM fact_production
""").df()


# =====================================
# 2. SALES KPIs
# =====================================

sales_kpis = con.execute("""
    SELECT
        currency,

        COUNT(*) AS sales_records,

        SUM(units_sold)
            AS total_units_sold,

        ROUND(SUM(gross_amount), 2)
            AS gross_revenue,

        ROUND(SUM(discount_amount), 2)
            AS total_discounts,

        ROUND(SUM(net_sales_amount), 2)
            AS net_revenue,

        ROUND(
            SUM(net_sales_amount) /
            NULLIF(SUM(units_sold), 0),
            2
        ) AS avg_selling_price,

        ROUND(
            100.0 * SUM(discount_amount) /
            NULLIF(SUM(gross_amount), 0),
            2
        ) AS discount_pct

    FROM fact_sales

    GROUP BY currency
""").df()


# =====================================
# 3. PLANT PERFORMANCE
# =====================================

plant_performance = con.execute("""
    SELECT
        p.plant_code,

        COUNT(*) AS production_records,

        SUM(p.units_produced)
            AS total_units_produced,

        ROUND(AVG(p.actual_hours), 2)
            AS avg_production_hours,

        SUM(p.defect_count)
            AS total_defects,

        ROUND(SUM(p.rework_hours), 2)
            AS total_rework_hours,

        ROUND(
            100.0 * AVG(p.first_pass_flag),
            2
        ) AS first_pass_yield_pct

    FROM fact_production p

    GROUP BY p.plant_code

    ORDER BY total_units_produced DESC
""").df()


# =====================================
# 4. DEALER PERFORMANCE
# =====================================

dealer_performance = con.execute("""
    SELECT
        s.dealer_code,
        s.currency,

        SUM(s.units_sold)
            AS total_units_sold,

        ROUND(SUM(s.gross_amount), 2)
            AS gross_revenue,

        ROUND(SUM(s.discount_amount), 2)
            AS total_discounts,

        ROUND(SUM(s.net_sales_amount), 2)
            AS net_revenue

    FROM fact_sales s

    GROUP BY s.dealer_code, s.currency

    ORDER BY net_revenue DESC
""").df()


# =====================================
# 5. VEHICLE MODEL PERFORMANCE
# =====================================

model_performance = con.execute("""
    SELECT
        v.model_code,
        v.model_name,
        s.currency,

        SUM(s.units_sold)
            AS total_units_sold,

        ROUND(SUM(s.net_sales_amount), 2)
            AS net_revenue

    FROM fact_sales s

    LEFT JOIN dim_vehicle v
        ON s.vehicle_key = v.vehicle_key

    GROUP BY
        v.model_code,
        v.model_name,
        s.currency

    ORDER BY total_units_sold DESC
""").df()


# =====================================
# 6. DAILY PRODUCTION TREND
# =====================================

daily_production = con.execute("""
    SELECT
        completion_date,

        SUM(units_produced)
            AS total_units_produced,

        ROUND(SUM(actual_hours), 2)
            AS production_hours

    FROM fact_production

    GROUP BY completion_date

    ORDER BY completion_date
""").df()


# =====================================
# 7. DAILY SALES TREND
# =====================================

daily_sales = con.execute("""
    SELECT
        invoice_date,
        currency,

        SUM(units_sold)
            AS total_units_sold,

        ROUND(SUM(net_sales_amount), 2)
            AS net_revenue

    FROM fact_sales

    GROUP BY invoice_date, currency

    ORDER BY invoice_date
""").df()


# =====================================
# 8. DEFECT ANALYSIS
# =====================================

defect_analysis = con.execute("""
    SELECT
        primary_defect_code,

        COUNT(*) AS production_records,

        SUM(defect_count)
            AS total_defects,

        ROUND(SUM(rework_hours), 2)
            AS total_rework_hours

    FROM fact_production

    GROUP BY primary_defect_code

    ORDER BY total_defects DESC NULLS LAST
""").df()


# =====================================
# 9. SAVE AND UPLOAD KPI TABLES
# =====================================

reports = {
    "production_kpis": production_kpis,
    "sales_kpis": sales_kpis,
    "plant_performance": plant_performance,
    "dealer_performance": dealer_performance,
    "model_performance": model_performance,
    "daily_production": daily_production,
    "daily_sales": daily_sales,
    "defect_analysis": defect_analysis
}

output_folder = root / "kpi_reports"

output_folder.mkdir(exist_ok=True)

for name, df in reports.items():

    print("\n" + "=" * 60)
    print(name.upper())
    print("=" * 60)

    print(df.to_string(index=False))

    # Save locally
    df.to_csv(
        output_folder / f"{name}.csv",
        index=False
    )

    # Upload to AWS S3
    s3.put_object(
        Bucket=BUCKET,
        Key=f"Gold/kpis/{name}.csv",
        Body=df.to_csv(index=False).encode("utf-8"),
        ContentType="text/csv"
    )

    print("\nUploaded:", name + ".csv")

con.close()

print("\n" + "=" * 60)
print("ALL BUSINESS KPIs GENERATED SUCCESSFULLY!")
print("=" * 60)
