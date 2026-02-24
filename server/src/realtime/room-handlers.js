import { findSnippetById } from "../repositories/snippet.repository.js";
import { validateSnippetId } from "../validators/snippet.validator.js";

const buildRoomName = (snippetId) => `snippet:${snippetId}`;

const toSocketError = (error) => ({
  success: false,
  error: {
    code: error.code || "ROOM_ERROR",
    message: error.message || "Room operation failed",
  },
});

const roomPayload = ({ roomName, snippet, socket }) => ({
  room: {
    id: roomName,
    snippetId: snippet.id,
    title: snippet.title,
    language: snippet.language,
  },
  socketId: socket.id,
  user: socket.data.user,
});

const acknowledge = (callback, payload) => {
  if (typeof callback === "function") {
    callback(payload);
  }
};

const leaveActiveRoom = (socket, reason = "leave") => {
  const activeRoom = socket.data.activeRoom;

  if (!activeRoom) {
    return null;
  }

  socket.leave(activeRoom.id);
  socket.data.activeRoom = null;

  const payload = {
    room: activeRoom,
    socketId: socket.id,
    user: socket.data.user,
    reason,
    leftAt: new Date().toISOString(),
  };

  socket.to(activeRoom.id).emit("room:member-left", payload);

  return payload;
};

export const registerRoomHandlers = (socket) => {
  socket.on("room:join", async (payload, callback) => {
    try {
      const snippetId = validateSnippetId(payload?.snippetId);
      const snippet = await findSnippetById(snippetId, socket.data.auth.userId);

      if (!snippet) {
        const error = new Error("Snippet not found");
        error.code = "SNIPPET_NOT_FOUND";
        throw error;
      }

      const roomName = buildRoomName(snippet.id);

      if (socket.data.activeRoom?.id === roomName) {
        const existingPayload = {
          success: true,
          ...roomPayload({ roomName, snippet, socket }),
          alreadyJoined: true,
        };

        acknowledge(callback, existingPayload);
        return;
      }

      leaveActiveRoom(socket, "switch-room");

      await socket.join(roomName);

      const joinedPayload = {
        success: true,
        ...roomPayload({ roomName, snippet, socket }),
        joinedAt: new Date().toISOString(),
      };

      socket.data.activeRoom = joinedPayload.room;
      socket.emit("room:joined", joinedPayload);
      socket.to(roomName).emit("room:member-joined", joinedPayload);
      acknowledge(callback, joinedPayload);
    } catch (error) {
      const errorPayload = toSocketError(error);

      socket.emit("room:error", errorPayload.error);
      acknowledge(callback, errorPayload);
    }
  });

  socket.on("room:leave", (_payload, callback) => {
    const leftPayload = leaveActiveRoom(socket);

    if (!leftPayload) {
      acknowledge(callback, {
        success: true,
        room: null,
        alreadyLeft: true,
      });
      return;
    }

    socket.emit("room:left", {
      success: true,
      ...leftPayload,
    });
    acknowledge(callback, {
      success: true,
      ...leftPayload,
    });
  });

  socket.on("disconnecting", (reason) => {
    leaveActiveRoom(socket, reason);
  });
};
