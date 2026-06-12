import { env } from "../config/env.js";

const jsonHeaders = () => ({
  authorization: `Bearer ${env.redis.restToken}`,
  "content-type": "application/json",
});

const createRedisError = (command, status, body) =>
  new Error(`Upstash Redis ${command} failed with ${status}: ${body}`);

export const isRedisConfigured = () => env.redis.isConfigured;

export const redisCommand = async (command) => {
  if (!isRedisConfigured()) {
    return null;
  }

  const response = await fetch(env.redis.restUrl, {
    method: "POST",
    headers: jsonHeaders(),
    body: JSON.stringify(command),
  });
  const responseBody = await response.text();

  if (!response.ok) {
    throw createRedisError(command[0], response.status, responseBody);
  }

  return responseBody ? JSON.parse(responseBody).result : null;
};

export const redisGetJson = async (key) => {
  const value = await redisCommand(["GET", key]);

  return value ? JSON.parse(value) : null;
};

export const redisSetJson = async (key, value, ttlSeconds) =>
  redisCommand(["SET", key, JSON.stringify(value), "EX", String(ttlSeconds)]);

export const redisDelete = async (key) => redisCommand(["DEL", key]);
