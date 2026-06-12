# Analytics

Local pandas reports for Phase 4 usage analytics.

## Setup

Create a Python virtual environment if you want to run the reports locally, then
install the analytics-only dependencies:

```bash
python -m pip install -r analytics/requirements.txt
```

The script reads `DB_*` values from `server/.env` by default. Environment
variables with the same names override file values.

## Generate reports

From the project root:

```bash
python analytics/usage_report.py --env server/.env --output analytics/output
```

Generated files are ignored by Git:

- `summary.json`
- `execution_language_counts.csv`
- `execution_result_counts.csv`
- `daily_execution_counts.csv`
- `snippet_language_counts.csv`
- `snippet_version_counts.csv`

These files are intended for local dashboard prototyping and interview demos.
The in-app dashboard does not read these generated files; it uses the protected
`GET /api/analytics/summary` endpoint for live MySQL aggregates.
