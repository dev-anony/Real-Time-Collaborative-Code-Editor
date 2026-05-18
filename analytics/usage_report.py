"""Generate local usage analytics from the project MySQL database.

The script reads the same DB_* values used by the server, queries durable
snippet and execution tables, then writes lightweight JSON/CSV reports.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from urllib.parse import quote_plus

import pandas as pd
from sqlalchemy import create_engine, text


DEFAULT_ENV_PATH = Path("server/.env")
DEFAULT_OUTPUT_DIR = Path("analytics/output")


def load_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}

    if not path.exists():
        return values

    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()

        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")

    return values


def env_value(key: str, env_file_values: dict[str, str], default: str = "") -> str:
    return os.environ.get(key) or env_file_values.get(key) or default


def build_mysql_url(env_file_values: dict[str, str]) -> str:
    host = env_value("DB_HOST", env_file_values, "localhost")
    port = env_value("DB_PORT", env_file_values, "3306")
    database = env_value("DB_NAME", env_file_values)
    user = env_value("DB_USER", env_file_values, "root")
    password = env_value("DB_PASSWORD", env_file_values)

    if not database:
        raise ValueError("DB_NAME is required")

    return (
        "mysql+pymysql://"
        f"{quote_plus(user)}:{quote_plus(password)}@{host}:{port}/"
        f"{quote_plus(database)}"
    )


def read_frame(connection, sql: str) -> pd.DataFrame:
    return pd.read_sql_query(text(sql), connection)


def summarize_executions(executions: pd.DataFrame) -> dict[str, object]:
    if executions.empty:
        return {
            "totalRuns": 0,
            "successRate": 0,
            "averageDurationMs": 0,
            "mostUsedLanguage": None,
        }

    success_count = int((executions["result_status"] == "success").sum())
    duration_series = executions["duration_ms"].dropna()
    language_counts = executions["language"].value_counts()

    return {
        "totalRuns": int(len(executions)),
        "successRate": round(success_count / len(executions), 4),
        "averageDurationMs": (
            round(float(duration_series.mean()), 2)
            if not duration_series.empty
            else 0
        ),
        "mostUsedLanguage": (
            str(language_counts.index[0]) if not language_counts.empty else None
        ),
    }


def write_csv(dataframe: pd.DataFrame, path: Path) -> None:
    dataframe.to_csv(path, index=False)


def generate_reports(mysql_url: str, output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    engine = create_engine(mysql_url)

    with engine.connect() as connection:
        executions = read_frame(
            connection,
            """
            SELECT language, result_status, duration_ms, created_at
            FROM execution_runs
            """,
        )
        snippets = read_frame(
            connection,
            """
            SELECT language, created_at
            FROM snippets
            """,
        )
        snippet_versions = read_frame(
            connection,
            """
            SELECT language, change_type, created_at
            FROM snippet_versions
            """,
        )

    if not executions.empty:
        executions["run_date"] = pd.to_datetime(executions["created_at"]).dt.date

    report = {
        "executions": summarize_executions(executions),
        "totalSnippets": int(len(snippets)),
        "totalSnippetVersions": int(len(snippet_versions)),
    }

    (output_dir / "summary.json").write_text(
        json.dumps(report, indent=2),
        encoding="utf-8",
    )

    write_csv(
        executions["language"].value_counts().rename_axis("language").reset_index(
            name="execution_count",
        )
        if not executions.empty
        else pd.DataFrame(columns=["language", "execution_count"]),
        output_dir / "execution_language_counts.csv",
    )
    write_csv(
        executions["result_status"]
        .value_counts()
        .rename_axis("result_status")
        .reset_index(name="count")
        if not executions.empty
        else pd.DataFrame(columns=["result_status", "count"]),
        output_dir / "execution_result_counts.csv",
    )
    write_csv(
        executions.groupby("run_date")
        .size()
        .rename("execution_count")
        .reset_index()
        if not executions.empty
        else pd.DataFrame(columns=["run_date", "execution_count"]),
        output_dir / "daily_execution_counts.csv",
    )
    write_csv(
        snippets["language"].value_counts().rename_axis("language").reset_index(
            name="snippet_count",
        )
        if not snippets.empty
        else pd.DataFrame(columns=["language", "snippet_count"]),
        output_dir / "snippet_language_counts.csv",
    )
    write_csv(
        snippet_versions.groupby(["language", "change_type"])
        .size()
        .rename("version_count")
        .reset_index()
        if not snippet_versions.empty
        else pd.DataFrame(columns=["language", "change_type", "version_count"]),
        output_dir / "snippet_version_counts.csv",
    )


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate pandas usage analytics from MySQL.",
    )
    parser.add_argument(
        "--env",
        default=str(DEFAULT_ENV_PATH),
        help="Path to a dotenv-style file containing DB_* values.",
    )
    parser.add_argument(
        "--output",
        default=str(DEFAULT_OUTPUT_DIR),
        help="Directory where report files should be written.",
    )

    return parser.parse_args()


def main() -> None:
    args = parse_args()
    env_file_values = load_env_file(Path(args.env))
    mysql_url = build_mysql_url(env_file_values)

    generate_reports(mysql_url, Path(args.output))


if __name__ == "__main__":
    main()
