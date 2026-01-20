import { AppError } from "../errors/app-error.js";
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

export const requireAuth = async (request, _response, next) => {
  try {
    const token = getBearerToken(request.headers.authorization);

    if (!token) {
      throw new AppError("Authentication is required", {
        statusCode: 401,
        code: "AUTH_REQUIRED",
      });
    }

    const payload = verifyAccessToken(token);
    const userId = Number(payload.sub);

    if (!Number.isSafeInteger(userId) || userId < 1) {
      throw new AppError("Invalid access token", {
        statusCode: 401,
        code: "INVALID_TOKEN",
      });
    }

    const user = await findUserById(userId);

    if (!user) {
      throw new AppError("The authenticated user no longer exists", {
        statusCode: 401,
        code: "USER_NOT_FOUND",
      });
    }

    request.auth = {
      userId,
      tokenPayload: payload,
    };
    request.user = user;

    next();
  } catch (error) {
    next(error);
  }
};
