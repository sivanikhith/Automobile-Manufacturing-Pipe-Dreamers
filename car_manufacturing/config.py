
import os
import re
import boto3
from pathlib import Path

# Central configuration
BUCKET = os.getenv(
    "S3_BUCKET",
    "abc-motors-hackathon-2026"
)

REGION = os.getenv(
    "AWS_REGION",
    "ap-southeast-2"
)

SOURCE = (
    Path(__file__).parent
    / "Car Manufacturing Use cases"
)

VIN_PATTERN = (
    r"(?:SYNTHCAR[0-9]{9}|[A-HJ-NPR-Z0-9]{17})"
)

s3 = boto3.client(
    "s3",
    region_name=REGION
)


# Discover local source folders dynamically
def discover_local_days():

    days = []

    for folder in SOURCE.iterdir():

        match = re.fullmatch(
            r"Source Files Day (\d+)",
            folder.name
        )

        if folder.is_dir() and match:

            days.append(
                (int(match.group(1)), folder)
            )

    return sorted(days)


# Discover all S3 objects under a prefix
def list_keys(prefix):

    paginator = s3.get_paginator(
        "list_objects_v2"
    )

    keys = []

    for page in paginator.paginate(
        Bucket=BUCKET,
        Prefix=prefix
    ):

        for obj in page.get("Contents", []):

            keys.append(obj["Key"])

    return keys


# Discover processing days from S3
def discover_s3_days(layer):

    days = set()

    for key in list_keys(f"{layer}/"):

        match = re.match(
            rf"{layer}/day(\d+)/",
            key
        )

        if match and key.endswith(".csv"):

            days.add(int(match.group(1)))

    return sorted(days)
