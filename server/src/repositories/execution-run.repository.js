import { databasePool } from "../config/database.js";

const executionRunColumns = `
  id,
  job_id AS jobId,
  user_id AS userId,
  language,
  status,
  result_status AS resultStatus,
  stdout,
  stderr,
  exit_code AS exitCode,
  \`signal\` AS \`signal\`,
  duration_ms AS durationMs,
  error_message AS errorMessage,
  created_at AS createdAt,
  started_at AS startedAt,
  finished_at AS finishedAt,
  updated_at AS updatedAt,
  persisted_at AS persistedAt
`;

const firstRow = (rows) => rows[0] || null;

const toDatabaseDate = (value) => (value ? new Date(value) : null);

export const findExecutionRunByJobId = async (jobId, userId) => {
  const [rows] = await databasePool.execute(
    `SELECT ${executionRunColumns}
    FROM execution_runs
    WHERE job_id = ? AND user_id = ?
    LIMIT 1`,
    [jobId, userId],
  );

  return firstRow(rows);
};

export const listExecutionRunsByUser = async (userId, limit = 20) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [rows] = await databasePool.execute(
    `SELECT ${executionRunColumns}
    FROM execution_runs
    WHERE user_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT ${safeLimit}`,
    [userId],
  );

  return rows;
};

export const createExecutionRun = async (job) => {
  await databasePool.execute(
    `INSERT INTO execution_runs (
      job_id,
      user_id,
      language,
      code,
      stdin,
      status,
      result_status,
      stdout,
      stderr,
      exit_code,
      \`signal\`,
      duration_ms,
      error_message,
      created_at,
      started_at,
      finished_at,
      updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      job.id,
      job.userId,
      job.language,
      job.code,
      job.stdin,
      job.status,
      job.resultStatus,
      job.stdout,
      job.stderr,
      job.exitCode,
      job.signal,
      job.durationMs,
      job.errorMessage,
      toDatabaseDate(job.createdAt),
      toDatabaseDate(job.startedAt),
      toDatabaseDate(job.finishedAt),
      toDatabaseDate(job.updatedAt),
    ],
  );

  return findExecutionRunByJobId(job.id, job.userId);
};
