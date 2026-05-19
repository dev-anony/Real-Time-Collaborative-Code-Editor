import { databasePool } from "../config/database.js";

const toCountMap = (rows, key, valueKey = "count") =>
  rows.reduce(
    (counts, row) => ({
      ...counts,
      [row[key]]: Number(row[valueKey]),
    }),
    {},
  );

const firstRow = (rows) => rows[0] || {};

export const getUsageSummary = async (userId) => {
  const [
    [snippetTotals],
    [snippetLanguageRows],
    [snippetVersionTotals],
    [executionTotals],
    [executionLanguageRows],
    [executionResultRows],
  ] = await Promise.all([
    databasePool.execute(
      `SELECT COUNT(*) AS totalSnippets
      FROM snippets
      WHERE user_id = ?`,
      [userId],
    ),
    databasePool.execute(
      `SELECT language, COUNT(*) AS count
      FROM snippets
      WHERE user_id = ?
      GROUP BY language
      ORDER BY count DESC, language ASC`,
      [userId],
    ),
    databasePool.execute(
      `SELECT COUNT(*) AS totalSnippetVersions
      FROM snippet_versions
      WHERE user_id = ?`,
      [userId],
    ),
    databasePool.execute(
      `SELECT
        COUNT(*) AS totalRuns,
        SUM(result_status = 'success') AS successfulRuns,
        AVG(duration_ms) AS averageDurationMs
      FROM execution_runs
      WHERE user_id = ?`,
      [userId],
    ),
    databasePool.execute(
      `SELECT language, COUNT(*) AS count
      FROM execution_runs
      WHERE user_id = ?
      GROUP BY language
      ORDER BY count DESC, language ASC`,
      [userId],
    ),
    databasePool.execute(
      `SELECT result_status AS resultStatus, COUNT(*) AS count
      FROM execution_runs
      WHERE user_id = ?
      GROUP BY result_status
      ORDER BY count DESC, result_status ASC`,
      [userId],
    ),
  ]);
  const snippetTotalsRow = firstRow(snippetTotals);
  const snippetVersionTotalsRow = firstRow(snippetVersionTotals);
  const executionTotalsRow = firstRow(executionTotals);
  const totalRuns = Number(executionTotalsRow.totalRuns || 0);
  const successfulRuns = Number(executionTotalsRow.successfulRuns || 0);

  return {
    snippets: {
      total: Number(snippetTotalsRow.totalSnippets || 0),
      byLanguage: toCountMap(snippetLanguageRows, "language"),
      versions: Number(snippetVersionTotalsRow.totalSnippetVersions || 0),
    },
    executions: {
      total: totalRuns,
      successful: successfulRuns,
      successRate: totalRuns > 0 ? successfulRuns / totalRuns : 0,
      averageDurationMs:
        executionTotalsRow.averageDurationMs === null
          ? 0
          : Number(executionTotalsRow.averageDurationMs || 0),
      byLanguage: toCountMap(executionLanguageRows, "language"),
      byResultStatus: toCountMap(executionResultRows, "resultStatus"),
    },
  };
};
