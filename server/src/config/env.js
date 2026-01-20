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
});
