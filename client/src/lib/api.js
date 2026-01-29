import { clientEnv } from "../config/env.js";

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const getResponseBody = async (response) => {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    return null;
  }

  return response.json();
};

export const apiRequest = async (
  path,
  { token, headers, body, ...options } = {},
) => {
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !requestHeaders.has("content-type")) {
    requestHeaders.set("content-type", "application/json");
  }

  if (token) {
    requestHeaders.set("authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${clientEnv.apiUrl}${path}`, {
    ...options,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const responseBody = await getResponseBody(response);

  if (!response.ok) {
    throw new ApiError(
      responseBody?.error?.message || `Request failed with status ${response.status}`,
      {
        status: response.status,
        code: responseBody?.error?.code,
        details: responseBody?.error?.details,
      },
    );
  }

  return responseBody?.data ?? null;
};
