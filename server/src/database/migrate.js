import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { closeDatabasePool, databasePool } from "../config/database.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationsDirectory = path.join(currentDirectory, "migrations");

const ensureMigrationsTable = async (connection) => {
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      filename VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY schema_migrations_filename_unique (filename)
    ) ENGINE = InnoDB
      DEFAULT CHARACTER SET = utf8mb4
      COLLATE = utf8mb4_unicode_ci
  `);
};

const getMigrationFiles = async () => {
  const entries = await readdir(migrationsDirectory, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));
};

const getAppliedMigrations = async (connection) => {
  const [rows] = await connection.execute(
    "SELECT filename FROM schema_migrations ORDER BY filename",
  );

  return new Set(rows.map((row) => row.filename));
};

const applyMigration = async (connection, filename) => {
  const migrationPath = path.join(migrationsDirectory, filename);
  const sql = await readFile(migrationPath, "utf8");

  await connection.beginTransaction();

  try {
    await connection.query(sql);
    await connection.execute(
      "INSERT INTO schema_migrations (filename) VALUES (?)",
      [filename],
    );
    await connection.commit();
    console.log(`Applied migration: ${filename}`);
  } catch (error) {
    await connection.rollback();
    throw error;
  }
};

const runMigrations = async () => {
  const connection = await databasePool.getConnection();

  try {
    await ensureMigrationsTable(connection);

    const [migrationFiles, appliedMigrations] = await Promise.all([
      getMigrationFiles(),
      getAppliedMigrations(connection),
    ]);

    const pendingMigrations = migrationFiles.filter(
      (filename) => !appliedMigrations.has(filename),
    );

    for (const filename of pendingMigrations) {
      await applyMigration(connection, filename);
    }

    if (pendingMigrations.length === 0) {
      console.log("Database schema is already up to date");
    }
  } finally {
    connection.release();
  }
};

try {
  await runMigrations();
} catch (error) {
  console.error("Database migration failed", error);
  process.exitCode = 1;
} finally {
  await closeDatabasePool();
}
