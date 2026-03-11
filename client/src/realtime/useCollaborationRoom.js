import { useCallback, useEffect, useMemo, useState } from "react";

import { useSocket } from "./SocketContext.jsx";

const createError = (message, code = "ROOM_ERROR") => ({ code, message });

export const useCollaborationRoom = (snippetId) => {
  const { isConnected, socket, status: socketStatus } = useSocket();
  const [room, setRoom] = useState(null);
  const [members, setMembers] = useState([]);
  const [remoteCursors, setRemoteCursors] = useState([]);
  const [remoteOperations, setRemoteOperations] = useState([]);
  const [version, setVersion] = useState(0);
  const [roomStatus, setRoomStatus] = useState("idle");
  const [roomError, setRoomError] = useState(null);

  useEffect(() => {
    if (!snippetId) {
      setRoom(null);
      setMembers([]);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(0);
      setRoomStatus("idle");
      setRoomError(null);
      return undefined;
    }

    if (!socket || !isConnected) {
      setRoom(null);
      setMembers([]);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(0);
      setRoomStatus("waiting");
      setRoomError(null);
      return undefined;
    }

    let isActive = true;

    const handleJoined = (payload) => {
      if (!isActive || payload?.room?.snippetId !== snippetId) {
        return;
      }

      setRoom(payload.room);
      setMembers(payload.members || []);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(payload.version || 0);
      setRoomStatus("joined");
      setRoomError(null);
    };

    const handleLeft = (payload) => {
      if (!isActive || payload?.room?.snippetId !== snippetId) {
        return;
      }

      setRoom(null);
      setMembers([]);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(0);
      setRoomStatus("idle");
    };

    const handlePresenceUpdate = (payload) => {
      if (!isActive || payload?.roomId !== `snippet:${snippetId}`) {
        return;
      }

      const nextMembers = payload.members || [];
      const activeSocketIds = new Set(
        nextMembers.map((member) => member.socketId),
      );

      setMembers(nextMembers);
      setRemoteCursors((current) =>
        current.filter((cursor) => activeSocketIds.has(cursor.socketId)),
      );
    };

    const handleCursorUpdate = (payload) => {
      if (!isActive || payload?.roomId !== `snippet:${snippetId}`) {
        return;
      }

      setRemoteCursors((current) => {
        const nextCursor = {
          socketId: payload.socketId,
          user: payload.user,
          selection: payload.selection,
          updatedAt: payload.updatedAt,
        };

        return [
          ...current.filter((cursor) => cursor.socketId !== payload.socketId),
          nextCursor,
        ];
      });
    };

    const handleDocumentOperation = (payload) => {
      if (!isActive || payload?.roomId !== `snippet:${snippetId}`) {
        return;
      }

      setVersion(payload.version || 0);
      setRemoteOperations((current) => [...current.slice(-24), payload]);
    };

    const handleError = (error) => {
      if (!isActive) {
        return;
      }

      setRoom(null);
      setMembers([]);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(0);
      setRoomStatus("error");
      setRoomError(error || createError("Room join failed"));
    };

    socket.on("room:joined", handleJoined);
    socket.on("room:left", handleLeft);
    socket.on("presence:update", handlePresenceUpdate);
    socket.on("cursor:selection-update", handleCursorUpdate);
    socket.on("document:operation", handleDocumentOperation);
    socket.on("room:error", handleError);

    setRoomStatus("joining");
    setRoomError(null);

    socket.timeout(5000).emit("room:join", { snippetId }, (error, response) => {
      if (!isActive) {
        return;
      }

      if (error) {
        handleError(createError("Room join timed out", "ROOM_JOIN_TIMEOUT"));
        return;
      }

      if (!response?.success) {
        handleError(response?.error || createError("Room join failed"));
        return;
      }

      setRoom(response.room);
      setMembers(response.members || []);
      setRemoteCursors([]);
      setRemoteOperations([]);
      setVersion(response.version || 0);
      setRoomStatus("joined");
      setRoomError(null);
    });

    return () => {
      isActive = false;
      socket.off("room:joined", handleJoined);
      socket.off("room:left", handleLeft);
      socket.off("presence:update", handlePresenceUpdate);
      socket.off("cursor:selection-update", handleCursorUpdate);
      socket.off("document:operation", handleDocumentOperation);
      socket.off("room:error", handleError);
      socket.emit("room:leave", { snippetId });
    };
  }, [isConnected, snippetId, socket]);

  const roomLabel = useMemo(() => {
    if (!snippetId) {
      return "Realtime idle";
    }

    if (roomStatus === "joined") {
      return `Realtime room ${room?.id || `snippet:${snippetId}`}`;
    }

    if (roomStatus === "error") {
      return roomError?.message || "Realtime room error";
    }

    if (roomStatus === "waiting") {
      return `Realtime ${socketStatus}`;
    }

    return `Realtime ${roomStatus}`;
  }, [room?.id, roomError?.message, roomStatus, snippetId, socketStatus]);

  const sendCursorSelection = useCallback(
    (selection) => {
      if (!socket || roomStatus !== "joined" || !room?.id || !selection) {
        return;
      }

      socket.volatile.emit("cursor:selection-change", {
        roomId: room.id,
        selection,
      });
    },
    [room?.id, roomStatus, socket],
  );

  const sendDocumentOperation = useCallback(
    (changes) => {
      if (!socket || roomStatus !== "joined" || !room?.id || !changes?.length) {
        return;
      }

      socket.timeout(5000).emit(
        "document:operation",
        {
          roomId: room.id,
          baseVersion: version,
          changes,
        },
        (error, response) => {
          if (error) {
            setRoomError(
              createError("Document operation timed out", "OPERATION_TIMEOUT"),
            );
            return;
          }

          if (!response?.success) {
            setRoomError(
              response?.error || createError("Document operation failed"),
            );
            return;
          }

          setVersion(response.version || version);
        },
      );
    },
    [room?.id, roomStatus, socket, version],
  );

  return {
    members,
    remoteCursors,
    remoteOperations,
    room,
    roomError,
    roomLabel,
    roomStatus,
    sendCursorSelection,
    sendDocumentOperation,
    version,
  };
};
