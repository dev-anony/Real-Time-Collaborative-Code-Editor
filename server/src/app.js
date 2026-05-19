import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";
import analyticsRouter from "./routes/analytics.routes.js";
import authRouter from "./routes/auth.routes.js";
import executionRouter from "./routes/execution.routes.js";
import healthRouter from "./routes/health.routes.js";
import snippetRouter from "./routes/snippet.routes.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

if (env.nodeEnv !== "test") {
  app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));
}

app.use("/api/analytics", analyticsRouter);
app.use("/api/auth", authRouter);
app.use("/api/executions", executionRouter);
app.use("/api/health", healthRouter);
app.use("/api/snippets", snippetRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
