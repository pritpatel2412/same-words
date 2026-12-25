import argparse
import json

from pipeline.build import AUDIO, CATALOGUE
from pipeline.prepare_cases import write_json


def main() -> None:
    parser = argparse.ArgumentParser(description="Mark reviewed Hindi cases ready for public play.")
    parser.add_argument("case_ids", nargs="+", help="Case IDs you have read and listened to.")
    args = parser.parse_args()
    if not CATALOGUE.is_file():
        parser.exit(1, "Build the Hindi catalogue first.\n")
    data = json.loads(CATALOGUE.read_bytes())
    by_id = {entry["case"]["id"]: entry for entry in data["cases"]}
    unknown = set(args.case_ids) - by_id.keys()
    if unknown:
        parser.exit(1, f"No verified audio for cases: {', '.join(sorted(unknown))}\n")
    for case_id in args.case_ids:
        entry = by_id[case_id]
        if not all((AUDIO / audio["file"]).is_file() for audio in entry["audio"].values()):
            parser.exit(1, f"Rebuild the missing audio for {case_id}.\n")
        entry["approved"] = True
    write_json(CATALOGUE.name, data)
    print(f"Approved cases: {', '.join(dict.fromkeys(args.case_ids))}")


if __name__ == "__main__":
    main()
