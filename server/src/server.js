import { createServer } from "node:http";

import app from "./app.js";
import { closeDatabasePool } from "./config/database.js";
import { env } from "./config/env.js";
import { createSocketServer } from "./realtime/socket.js";

const server = createServer(app);
const io = createSocketServer(server);

server.listen(env.port, () => {
  console.log(`API listening on port ${env.port} in ${env.nodeEnv} mode`);
});

let isShuttingDown = false;

const shutdown = (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`${signal} received; closing HTTP server`);

  io.close();

  server.close(async (error) => {
    if (error) {
      console.error("Failed to close HTTP server cleanly", error);
      process.exitCode = 1;
    }

    try {
      await closeDatabasePool();
    } catch (databaseError) {
      console.error("Failed to close database pool cleanly", databaseError);
      process.exitCode = 1;
    }
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
