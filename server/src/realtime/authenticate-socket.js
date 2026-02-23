import { findUserById } from "../repositories/user.repository.js";
import { verifyAccessToken } from "../utils/token.js";

const getBearerToken = (authorizationHeader) => {
  if (typeof authorizationHeader !== "string") {
    return null;
  }

  const [scheme, token, ...extraParts] = authorizationHeader
    .trim()
    .split(/\s+/);

  if (
    scheme?.toLowerCase() !== "bearer" ||
    !token ||
    extraParts.length > 0
  ) {
    return null;
  }

  return token;
};

const getHandshakeToken = (socket) => {
  const authToken = socket.handshake.auth?.token;

  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.trim();
  }

  return getBearerToken(socket.handshake.headers.authorization);
};

const createSocketAuthError = (message, code) => {
  const error = new Error(message);
  error.data = { code };
  return error;
};

export const authenticateSocket = async (socket, next) => {
  try {
    const token = getHandshakeToken(socket);

    if (!token) {
      return next(
        createSocketAuthError("Authentication is required", "AUTH_REQUIRED"),
      );
    }

    const payload = verifyAccessToken(token);
    const userId = Number(payload.sub);

    if (!Number.isSafeInteger(userId) || userId < 1) {
      return next(
        createSocketAuthError("Invalid access token", "INVALID_TOKEN"),
      );
    }

    const user = await findUserById(userId);

    if (!user) {
      return next(
        createSocketAuthError(
          "The authenticated user no longer exists",
          "USER_NOT_FOUND",
        ),
      );
    }

    socket.data.auth = {
      userId,
      tokenPayload: payload,
    };
    socket.data.user = user;

    return next();
  } catch (error) {
    return next(
      createSocketAuthError(
        error.statusCode === 401
          ? error.message
          : "Socket authentication failed",
        error.code || "SOCKET_AUTH_FAILED",
      ),
    );
  }
};
