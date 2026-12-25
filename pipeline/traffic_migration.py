"""Add optional country and traffic labels to the existing Neon guess records."""

import argparse

import psycopg

from api.database import direct_url
from pipeline.config import read_setting

TRAFFIC_DDL = """
    ALTER TABLE same_words.guesses
      ADD COLUMN IF NOT EXISTS country_code text CHECK (country_code ~ '^[A-Z]{2}$'),
      ADD COLUMN IF NOT EXISTS traffic_signal text
        CHECK (traffic_signal IN ('browser_like', 'automation_hint', 'unknown'))
"""


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Commit the additive schema migration.")
    args = parser.parse_args()
    url = read_setting("DATABASE_URL")
    if not url:
        parser.exit(1, "Set DATABASE_URL in the local .env first.\n")
    try:
        with psycopg.connect(direct_url(url), connect_timeout=10) as conn:
            conn.execute("SET LOCAL lock_timeout = '5s'")
            conn.execute(TRAFFIC_DDL)
            if not args.apply:
                conn.rollback()
    except psycopg.Error as error:
        parser.exit(1, f"Traffic migration failed ({error.sqlstate or type(error).__name__}).\n")
    print("Traffic columns applied." if args.apply else "Traffic migration verified and rolled back.")


if __name__ == "__main__":
    main()
