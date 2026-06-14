import { databasePool } from "../config/database.js";

export const snippetVersionChangeTypes = Object.freeze({
  create: "create",
  update: "update",
});

const snippetVersionColumns = `
  id,
  snippet_id AS snippetId,
  user_id AS userId,
  version_number AS versionNumber,
  title,
  language,
  change_type AS changeType,
  created_at AS createdAt
`;

const snippetVersionDetailColumns = `
  ${snippetVersionColumns},
  code
`;

const firstRow = (rows) => rows[0] || null;

export const findSnippetVersionById = async (
  id,
  userId,
  executor = databasePool,
) => {
  const [rows] = await executor.execute(
    `SELECT ${snippetVersionColumns}
    FROM snippet_versions
    WHERE id = ? AND user_id = ?
    LIMIT 1`,
    [id, userId],
  );

  return firstRow(rows);
};

export const listSnippetVersions = async ({
  snippetId,
  userId,
  limit = 20,
}) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [rows] = await databasePool.execute(
    `SELECT ${snippetVersionColumns}
    FROM snippet_versions
    WHERE snippet_id = ? AND user_id = ?
    ORDER BY version_number DESC
    LIMIT ${safeLimit}`,
    [snippetId, userId],
  );

  return rows;
};

export const findSnippetVersionDetail = async ({
  snippetId,
  versionId,
  userId,
}) => {
  const [rows] = await databasePool.execute(
    `SELECT ${snippetVersionDetailColumns}
    FROM snippet_versions
    WHERE id = ? AND snippet_id = ? AND user_id = ?
    LIMIT 1`,
    [versionId, snippetId, userId],
  );

  return firstRow(rows);
};

const getNextSnippetVersionNumber = async (snippetId, executor) => {
  const [rows] = await executor.execute(
    `SELECT version_number AS versionNumber
    FROM snippet_versions
    WHERE snippet_id = ?
    ORDER BY version_number DESC
    LIMIT 1
    FOR UPDATE`,
    [snippetId],
  );
  const latestVersionNumber = Number(rows[0]?.versionNumber || 0);

  return latestVersionNumber + 1;
};

export const createSnippetVersion = async (
  { snippetId, userId, title, language, code, changeType },
  executor = databasePool,
) => {
  const versionNumber = await getNextSnippetVersionNumber(
    snippetId,
    executor,
  );
  const [result] = await executor.execute(
    `INSERT INTO snippet_versions (
      snippet_id,
      user_id,
      version_number,
      title,
      language,
      code,
      change_type
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [snippetId, userId, versionNumber, title, language, code, changeType],
  );

  return findSnippetVersionById(result.insertId, userId, executor);
};
