import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { io } from "socket.io-client";

import { useAuth } from "../auth/AuthContext.jsx";
import { clientEnv } from "../config/env.js";

const SocketContext = createContext(null);

function SocketProvider({ children }) {
  const { isAuthenticated, isLoading, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState("idle");
  const [lastError, setLastError] = useState(null);
  const [serverReady, setServerReady] = useState(null);

  useEffect(() => {
    if (isLoading || !isAuthenticated || !token) {
      setSocket(null);
      setStatus("idle");
      setLastError(null);
      setServerReady(null);
      return undefined;
    }

    const realtimeSocket = io(clientEnv.socketUrl, {
      auth: { token },
      autoConnect: false,
      reconnectionAttempts: 5,
      transports: ["websocket", "polling"],
    });

    const handleConnect = () => {
      setStatus("connected");
      setLastError(null);
    };

    const handleDisconnect = () => {
      setStatus("disconnected");
      setServerReady(null);
    };

    const handleConnectError = (error) => {
      setStatus("error");
      setLastError(error);
    };

    const handleServerReady = (payload) => {
      setServerReady(payload);
    };

    realtimeSocket.on("connect", handleConnect);
    realtimeSocket.on("disconnect", handleDisconnect);
    realtimeSocket.on("connect_error", handleConnectError);
    realtimeSocket.on("server:ready", handleServerReady);

    setSocket(realtimeSocket);
    setStatus("connecting");
    realtimeSocket.connect();

    return () => {
      realtimeSocket.off("connect", handleConnect);
      realtimeSocket.off("disconnect", handleDisconnect);
      realtimeSocket.off("connect_error", handleConnectError);
      realtimeSocket.off("server:ready", handleServerReady);
      realtimeSocket.disconnect();
    };
  }, [isAuthenticated, isLoading, token]);

  const value = useMemo(
    () => ({
      socket,
      status,
      isConnected: status === "connected",
      lastError,
      serverReady,
    }),
    [lastError, serverReady, socket, status],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export const useSocket = () => {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }

  return context;
};

export default SocketProvider;
