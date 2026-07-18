# Analytics

Offline pandas reports for usage analytics.

The browser dashboard uses the API endpoint `GET /api/analytics/summary`.
This folder is for generating local JSON/CSV files from MySQL when you want
files you can inspect separately.

## Requirements

- Python 3
- MySQL reachable using the same `DB_*` values used by the server

Install dependencies:

```bash
python -m pip install -r analytics/requirements.txt
```

## Generate reports

From the project root:

```bash
python analytics/usage_report.py --env server/.env --output analytics/output
```

Generated files:

- `summary.json`
- `execution_language_counts.csv`
- `execution_result_counts.csv`
- `daily_execution_counts.csv`
- `snippet_language_counts.csv`
- `snippet_version_counts.csv`

The output directory is ignored by Git.

## Data sources

The report reads:

- `snippets`
- `snippet_versions`
- `execution_runs`

Useful metrics:

- total snippets
- snippets by language
- total snippet versions
- execution count
- execution language usage
- execution result breakdown
- daily execution counts
- average execution duration
