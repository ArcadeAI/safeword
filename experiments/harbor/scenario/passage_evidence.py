"""Reconcile sanitized passage evidence offline."""

import argparse
import json
from pathlib import Path


def move_report(packet):
    return {"decision": "unassessed", "location": packet["baseline"], "reasons": []}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--move-control", type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(move_report(json.loads(args.move_control.read_text()))))


if __name__ == "__main__":
    main()
