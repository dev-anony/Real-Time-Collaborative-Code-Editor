import { useCallback, useEffect, useMemo, useState } from "react";

import { useSocket } from "./SocketContext.jsx";

const createError = (message, code = "ROOM_ERROR") => ({ code, message });

export const useCollaborationRoom = (snippetId) => {
  const { isConnected, socket, status: socketStatus } = useSocket();
  const [room, setRoom] = useState(null);
  const [members, setMembers] = useState([]);
  const [roomStatus, setRoomStatus] = useState("idle");
  const [roomError, setRoomError] = useState(null);

  useEffect(() => {
    if (!snippetId) {
      setRoom(null);
      setMembers([]);
      setRoomStatus("idle");
      setRoomError(null);
      return undefined;
    }

    if (!socket || !isConnected) {
      setRoom(null);
      setMembers([]);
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
      setRoomStatus("joined");
      setRoomError(null);
    };

    const handleLeft = (payload) => {
      if (!isActive || payload?.room?.snippetId !== snippetId) {
        return;
      }

      setRoom(null);
      setMembers([]);
      setRoomStatus("idle");
    };

    const handlePresenceUpdate = (payload) => {
      if (!isActive || payload?.roomId !== `snippet:${snippetId}`) {
        return;
      }

      setMembers(payload.members || []);
    };

    const handleError = (error) => {
      if (!isActive) {
        return;
      }

      setRoom(null);
      setMembers([]);
      setRoomStatus("error");
      setRoomError(error || createError("Room join failed"));
    };

    socket.on("room:joined", handleJoined);
    socket.on("room:left", handleLeft);
    socket.on("presence:update", handlePresenceUpdate);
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
      setRoomStatus("joined");
      setRoomError(null);
    });

    return () => {
      isActive = false;
      socket.off("room:joined", handleJoined);
      socket.off("room:left", handleLeft);
      socket.off("presence:update", handlePresenceUpdate);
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

  return {
    members,
    room,
    roomError,
    roomLabel,
    roomStatus,
    sendCursorSelection,
  };
};
