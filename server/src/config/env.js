import "dotenv/config";

const parseInteger = (name, value, { min = 1, max = 65535 } = {}) => {
  const parsedValue = Number(value);

  if (
    !Number.isInteger(parsedValue) ||
    parsedValue < min ||
    parsedValue > max
  ) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }

  return parsedValue;
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInteger("PORT", process.env.PORT || "5000"),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  database: Object.freeze({
    host: process.env.DB_HOST || "localhost",
    port: parseInteger("DB_PORT", process.env.DB_PORT || "3306"),
    name: process.env.DB_NAME || "collaborative_code_editor",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    ssl: process.env.DB_SSL === "true",
    connectionLimit: parseInteger(
      "DB_CONNECTION_LIMIT",
      process.env.DB_CONNECTION_LIMIT || "10",
      { max: 100 },
    ),
  }),
  jwt: Object.freeze({
    secret: process.env.JWT_SECRET || "",
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    issuer: process.env.JWT_ISSUER || "collaborative-editor-api",
    audience: process.env.JWT_AUDIENCE || "collaborative-editor-client",
  }),
  execution: Object.freeze({
    workDir:
      process.env.EXECUTION_WORK_DIR ||
      (process.env.VERCEL ? "/tmp/editor-runs" : ".runner"),
    timeoutMs: parseInteger(
      "EXECUTION_TIMEOUT_MS",
      process.env.EXECUTION_TIMEOUT_MS || "3000",
      { min: 100, max: 30000 },
    ),
    memoryLimitMb: parseInteger(
      "EXECUTION_MEMORY_LIMIT_MB",
      process.env.EXECUTION_MEMORY_LIMIT_MB || "128",
      { min: 16, max: 1024 },
    ),
    maxOutputBytes: parseInteger(
      "EXECUTION_MAX_OUTPUT_BYTES",
      process.env.EXECUTION_MAX_OUTPUT_BYTES || "20000",
      { min: 1024, max: 1048576 },
    ),
    maxCodeBytes: parseInteger(
      "EXECUTION_MAX_CODE_BYTES",
      process.env.EXECUTION_MAX_CODE_BYTES || "50000",
      { min: 100, max: 1048576 },
    ),
    maxStdinBytes: parseInteger(
      "EXECUTION_MAX_STDIN_BYTES",
      process.env.EXECUTION_MAX_STDIN_BYTES || "10000",
      { min: 0, max: 1048576 },
    ),
    binaries: Object.freeze({
      node: process.env.EXECUTION_NODE_BIN || process.execPath,
      python: process.env.EXECUTION_PYTHON_BIN || "python",
      cppCompiler: process.env.EXECUTION_CPP_COMPILER || "g++",
    }),
  }),
  redis: Object.freeze({
    restUrl: process.env.UPSTASH_REDIS_REST_URL || "",
    restToken: process.env.UPSTASH_REDIS_REST_TOKEN || "",
    roomStateTtlSeconds: parseInteger(
      "REDIS_ROOM_STATE_TTL_SECONDS",
      process.env.REDIS_ROOM_STATE_TTL_SECONDS || "3600",
      { min: 60, max: 86400 },
    ),
    isConfigured: Boolean(
      process.env.UPSTASH_REDIS_REST_URL &&
        process.env.UPSTASH_REDIS_REST_TOKEN,
    ),
  }),
});
