import { isRedisConfigured } from "../cache/upstash-redis.js";

export const configureRealtimeScaling = (io) => {
  const mode = isRedisConfigured() ? "redis-ready" : "single-process";

  io.engine.on("initial_headers", (headers) => {
    headers["x-realtime-mode"] = mode;
  });

  console.log(`Realtime scaling mode: ${mode}`);

  return {
    mode,
    usesRedis: isRedisConfigured(),
  };
};
