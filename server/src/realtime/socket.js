import { Server } from "socket.io";

import { env } from "../config/env.js";
import { authenticateSocket } from "./authenticate-socket.js";
import { registerRoomHandlers } from "./room-handlers.js";
import { configureRealtimeScaling } from "./scaling.js";

export const createSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  const scaling = configureRealtimeScaling(io);

  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    console.log(
      `Socket connected: ${socket.id} as user ${socket.data.user.email}`,
    );

    socket.emit("server:ready", {
      socketId: socket.id,
      user: socket.data.user,
      connectedAt: new Date().toISOString(),
      realtimeMode: scaling.mode,
    });

    registerRoomHandlers(io, socket);

    socket.on("disconnect", (reason) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
};
