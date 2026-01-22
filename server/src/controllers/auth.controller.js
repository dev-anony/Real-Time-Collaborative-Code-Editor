import { AppError } from "../errors/app-error.js";
import {
  createUser,
  findUserByEmail,
} from "../repositories/user.repository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createAccessToken } from "../utils/token.js";
import {
  validateLoginInput,
  validateRegistrationInput,
} from "../validators/auth.validator.js";

const authenticationResponse = (user) => ({
  token: createAccessToken(user.id),
  user,
});

export const register = async (request, response) => {
  const { name, email, password } = validateRegistrationInput(request.body);
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    throw new AppError("An account with this email already exists", {
      statusCode: 409,
      code: "EMAIL_IN_USE",
    });
  }

  const passwordHash = await hashPassword(password);
  const user = await createUser({ name, email, passwordHash });

  response.status(201).json({
    success: true,
    data: authenticationResponse(user),
  });
};

export const login = async (request, response) => {
  const { email, password } = validateLoginInput(request.body);
  const user = await findUserByEmail(email);
  const passwordMatches =
    user && (await verifyPassword(password, user.passwordHash));

  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password", {
      statusCode: 401,
      code: "INVALID_CREDENTIALS",
    });
  }

  const { passwordHash, ...publicUser } = user;

  response.status(200).json({
    success: true,
    data: authenticationResponse(publicUser),
  });
};

export const getCurrentUser = (request, response) => {
  response.status(200).json({
    success: true,
    data: {
      user: request.user,
    },
  });
};
