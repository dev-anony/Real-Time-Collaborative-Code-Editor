import "dotenv/config";

const parsePort = (value) => {
  const port = Number.parseInt(value, 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parsePort(process.env.PORT || "5000"),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
});
