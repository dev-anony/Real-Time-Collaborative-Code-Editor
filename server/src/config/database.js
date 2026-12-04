import mysql from "mysql2/promise";

import { env } from "./env.js";

export const databasePool = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  database: env.database.name,
  user: env.database.user,
  password: env.database.password,
  ...(env.database.ssl ? { ssl: { minVersion: "TLSv1.2" } } : {}),
  waitForConnections: true,
  connectionLimit: env.database.connectionLimit,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  timezone: "Z",
});

export const closeDatabasePool = () => databasePool.end();
