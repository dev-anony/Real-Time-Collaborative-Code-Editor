import { findSnippetById } from "../repositories/snippet.repository.js";
import { validateSnippetId } from "../validators/snippet.validator.js";
import {
  deleteCachedRoomState,
  readCachedRoomState,
  writeCachedRoomState,
} from "./room-state-cache.js";

const buildRoomName = (snippetId) => `snippet:${snippetId}`;
const roomMembers = new Map();
const roomVersions = new Map();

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

const getRoomVersion = (roomId) => roomVersions.get(roomId) || 0;

const incrementRoomVersion = (roomId) => {
  const nextVersion = getRoomVersion(roomId) + 1;

  roomVersions.set(roomId, nextVersion);

  return nextVersion;
};

const isPositiveInteger = (value) =>
  Number.isSafeInteger(value) && value >= 1;

const isNonNegativeInteger = (value) =>
  Number.isSafeInteger(value) && value >= 0;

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

const normalizeTextOperation = (operation) => {
  const range = {
    startLineNumber: Number(operation?.range?.startLineNumber),
    startColumn: Number(operation?.range?.startColumn),
    endLineNumber: Number(operation?.range?.endLineNumber),
    endColumn: Number(operation?.range?.endColumn),
  };
  const text = typeof operation?.text === "string" ? operation.text : null;
  const rangeLength = Number(operation?.rangeLength);
  const rangeOffset = Number(operation?.rangeOffset);

  const isValidRange = Object.values(range).every(isPositiveInteger);
  const isValidOffsets =
    isNonNegativeInteger(rangeLength) && isNonNegativeInteger(rangeOffset);

  if (!isValidRange || !isValidOffsets || text === null) {
    return null;
  }

  return {
    range,
    rangeLength,
    rangeOffset,
    text,
  };
};

const getPresenceMembers = (roomId) =>
  Array.from(roomMembers.get(roomId)?.values() || []);

const persistRoomState = (roomId) =>
  writeCachedRoomState({
    roomId,
    members: getPresenceMembers(roomId),
    version: getRoomVersion(roomId),
  });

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

const removePresenceMember = async (roomId, socketId) => {
  const members = roomMembers.get(roomId);

  if (!members) {
    return;
  }

  members.delete(socketId);

  if (members.size === 0) {
    roomMembers.delete(roomId);
    roomVersions.delete(roomId);
    await deleteCachedRoomState(roomId);
    return;
  }

  await persistRoomState(roomId);
};

const emitPresenceUpdate = (io, roomId) => {
  io.to(roomId).emit("presence:update", {
    roomId,
    members: getPresenceMembers(roomId),
    updatedAt: new Date().toISOString(),
  });
};

const leaveActiveRoom = async (io, socket, reason = "leave") => {
  const activeRoom = socket.data.activeRoom;

  if (!activeRoom) {
    return null;
  }

  await removePresenceMember(activeRoom.id, socket.id);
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
        const cachedState = await readCachedRoomState(roomName);
        const existingPayload = {
          success: true,
          ...roomPayload({ roomName, snippet, socket }),
          members: getPresenceMembers(roomName),
          version: cachedState?.version ?? getRoomVersion(roomName),
          alreadyJoined: true,
        };

        acknowledge(callback, existingPayload);
        return;
      }

      await leaveActiveRoom(io, socket, "switch-room");

      await socket.join(roomName);
      const member = addPresenceMember(roomName, socket);
      const cachedState = await readCachedRoomState(roomName);

      if (Number.isSafeInteger(cachedState?.version)) {
        roomVersions.set(roomName, cachedState.version);
      }

      const joinedPayload = {
        success: true,
        ...roomPayload({ roomName, snippet, socket }),
        member,
        members: getPresenceMembers(roomName),
        version: getRoomVersion(roomName),
        joinedAt: new Date().toISOString(),
      };

      socket.data.activeRoom = joinedPayload.room;
      await persistRoomState(roomName);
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

  socket.on("room:leave", async (_payload, callback) => {
    const leftPayload = await leaveActiveRoom(io, socket);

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

  socket.on("document:operation", async (payload, callback) => {
    const activeRoom = socket.data.activeRoom;

    if (!activeRoom || payload?.roomId !== activeRoom.id) {
      acknowledge(callback, {
        success: false,
        error: {
          code: "ROOM_REQUIRED",
          message: "Join a collaboration room before sending operations",
        },
      });
      return;
    }

    const changes = Array.isArray(payload?.changes)
      ? payload.changes.map(normalizeTextOperation)
      : [];

    if (changes.length === 0 || changes.some((change) => change === null)) {
      const error = {
        code: "INVALID_DOCUMENT_OPERATION",
        message: "Document operation changes must include Monaco ranges",
      };

      socket.emit("document:error", error);
      acknowledge(callback, {
        success: false,
        error,
      });
      return;
    }

    const baseVersion = Number(payload?.baseVersion);
    const currentVersion = getRoomVersion(activeRoom.id);
    const nextVersion = incrementRoomVersion(activeRoom.id);
    const operationId = `${socket.id}:${nextVersion}`;
    const operationPayload = {
      roomId: activeRoom.id,
      operationId,
      socketId: socket.id,
      user: socket.data.user,
      baseVersion: isNonNegativeInteger(baseVersion)
        ? baseVersion
        : currentVersion,
      version: nextVersion,
      changes,
      createdAt: new Date().toISOString(),
    };

    socket.to(activeRoom.id).emit("document:operation", operationPayload);
    await persistRoomState(activeRoom.id);
    acknowledge(callback, {
      success: true,
      operationId,
      version: nextVersion,
    });
  });

  socket.on("disconnecting", (reason) => {
    void leaveActiveRoom(io, socket, reason);
  });
};
