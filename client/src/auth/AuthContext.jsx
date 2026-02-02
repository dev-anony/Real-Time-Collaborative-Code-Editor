import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiRequest } from "../lib/api.js";

const TOKEN_STORAGE_KEY = "collab-code-access-token";
const AuthContext = createContext(null);

const getStoredToken = () => localStorage.getItem(TOKEN_STORAGE_KEY);

function AuthProvider({ children }) {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setIsLoading(false);
  }, []);

  const saveSession = useCallback((session) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    setIsLoading(false);

    return session.user;
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return undefined;
    }

    const abortController = new AbortController();

    const restoreSession = async () => {
      try {
        const data = await apiRequest("/auth/me", {
          token,
          signal: abortController.signal,
        });

        setUser(data.user);
      } catch (error) {
        if (error.name !== "AbortError") {
          clearSession();
        }
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => abortController.abort();
  }, [clearSession, token]);

  const login = useCallback(
    async (credentials) => {
      const session = await apiRequest("/auth/login", {
        method: "POST",
        body: credentials,
      });

      return saveSession(session);
    },
    [saveSession],
  );

  const register = useCallback(
    async (details) => {
      const session = await apiRequest("/auth/register", {
        method: "POST",
        body: details,
      });

      return saveSession(session);
    },
    [saveSession],
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isLoading,
      login,
      register,
      logout: clearSession,
    }),
    [clearSession, isLoading, login, register, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};

export default AuthProvider;
