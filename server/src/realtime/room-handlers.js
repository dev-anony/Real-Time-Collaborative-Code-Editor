import { findSnippetById } from "../repositories/snippet.repository.js";
import { validateSnippetId } from "../validators/snippet.validator.js";

const buildRoomName = (snippetId) => `snippet:${snippetId}`;
const roomMembers = new Map();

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

const isPositiveInteger = (value) =>
  Number.isSafeInteger(value) && value >= 1;

const normalizeCursorSelection = (selection) => {
  const normalizedSelection = {
    startLineNumber: Number(selection?.startLineNumber),
    startColumn: Number(selection?.startColumn),
    endLineNumber: Number(selection?.endLineNumber),
    endColumn: Number(selection?.endColumn),
    positionLineNumber: Number(selection?.positionLineNumber),
    positionColumn: Number(selection?.positionColumn),
  };

  const isValidSelection = Object.values(normalizedSelection).every(
    isPositiveInteger,
  );

  if (!isValidSelection) {
    return null;
  }

  return normalizedSelection;
};

const getPresenceMembers = (roomId) =>
  Array.from(roomMembers.get(roomId)?.values() || []);

const addPresenceMember = (roomId, socket) => {
  const members = roomMembers.get(roomId) || new Map();
  const member = {
    socketId: socket.id,
    user: socket.data.user,
    joinedAt: new Date().toISOString(),
  };

  members.set(socket.id, member);
  roomMembers.set(roomId, members);

  return member;
};

const removePresenceMember = (roomId, socketId) => {
  const members = roomMembers.get(roomId);

  if (!members) {
    return;
  }

  members.delete(socketId);

  if (members.size === 0) {
    roomMembers.delete(roomId);
  }
};

const emitPresenceUpdate = (io, roomId) => {
  io.to(roomId).emit("presence:update", {
    roomId,
    members: getPresenceMembers(roomId),
    updatedAt: new Date().toISOString(),
  });
};

const leaveActiveRoom = (io, socket, reason = "leave") => {
  const activeRoom = socket.data.activeRoom;

  if (!activeRoom) {
    return null;
  }

  removePresenceMember(activeRoom.id, socket.id);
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
  emitPresenceUpdate(io, activeRoom.id);

  return payload;
};

export const registerRoomHandlers = (io, socket) => {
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
          members: getPresenceMembers(roomName),
          alreadyJoined: true,
        };

        acknowledge(callback, existingPayload);
        return;
      }

      leaveActiveRoom(io, socket, "switch-room");

      await socket.join(roomName);
      const member = addPresenceMember(roomName, socket);

      const joinedPayload = {
        success: true,
        ...roomPayload({ roomName, snippet, socket }),
        member,
        members: getPresenceMembers(roomName),
        joinedAt: new Date().toISOString(),
      };

      socket.data.activeRoom = joinedPayload.room;
      socket.emit("room:joined", joinedPayload);
      socket.to(roomName).emit("room:member-joined", joinedPayload);
      emitPresenceUpdate(io, roomName);
      acknowledge(callback, joinedPayload);
    } catch (error) {
      const errorPayload = toSocketError(error);

      socket.emit("room:error", errorPayload.error);
      acknowledge(callback, errorPayload);
    }
  });

  socket.on("room:leave", (_payload, callback) => {
    const leftPayload = leaveActiveRoom(io, socket);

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

  socket.on("cursor:selection-change", (payload) => {
    const activeRoom = socket.data.activeRoom;

    if (!activeRoom || payload?.roomId !== activeRoom.id) {
      return;
    }

    const selection = normalizeCursorSelection(payload?.selection);

    if (!selection) {
      socket.emit("cursor:error", {
        code: "INVALID_CURSOR_SELECTION",
        message: "Cursor selection must include positive line and column values",
      });
      return;
    }

    socket.to(activeRoom.id).emit("cursor:selection-update", {
      roomId: activeRoom.id,
      socketId: socket.id,
      user: socket.data.user,
      selection,
      updatedAt: new Date().toISOString(),
    });
  });

  socket.on("disconnecting", (reason) => {
    leaveActiveRoom(io, socket, reason);
  });
};
