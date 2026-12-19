
import subprocess
import sys
import time
from pathlib import Path

root = Path(__file__).resolve().parent

scripts = [
    ("Bronze Ingestion", "ingestion.py"),
    ("Silver Cleaning", "silver.py"),
    ("Data Quality Validation", "data_quality.py"),
    ("Gold Initialization", "gold.py"),
    ("Dimension Tables", "dimensions.py"),
    ("CDC and Fact Tables", "cdc.py"),
    ("Business KPIs", "kpi.py")
]

start_time = time.time()

print("=" * 60)
print("ABC MOTORS - END TO END DATA PIPELINE")
print("=" * 60)

for step, (stage, script) in enumerate(scripts, start=1):

    print("\n" + "=" * 60, flush=True)
    print(f"STEP {step}/{len(scripts)}: {stage}", flush=True)
    print(f"Running: {script}", flush=True)
    print("=" * 60, flush=True)

    stage_start = time.time()

    try:
        subprocess.run(
            [sys.executable, str(root / script)],
            cwd=root,
            check=True
        )

    except subprocess.CalledProcessError:
        print(f"\nFAILED: {stage}")
        print("Pipeline stopped due to an error.")
        sys.exit(1)

    elapsed = time.time() - stage_start

    print(f"\nSUCCESS: {stage}")
    print(f"Execution time: {elapsed:.2f} seconds")

total_time = time.time() - start_time

print("\n" + "=" * 60)
print("END TO END PIPELINE COMPLETED SUCCESSFULLY!")
print("Bronze, Silver, Gold and KPIs are ready.")
print(f"Total execution time: {total_time:.2f} seconds")
print("=" * 60)
