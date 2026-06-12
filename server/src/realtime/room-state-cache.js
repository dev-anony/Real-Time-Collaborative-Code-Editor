import {
  redisDelete,
  redisGetJson,
  redisSetJson,
} from "../cache/upstash-redis.js";
import { env } from "../config/env.js";

const roomStateKey = (roomId) => `room:${roomId}:state`;

const logCacheWarning = (action, roomId, error) => {
  console.warn(
    `Failed to ${action} Redis room state for ${roomId}`,
    error,
  );
};

export const readCachedRoomState = async (roomId) => {
  try {
    return await redisGetJson(roomStateKey(roomId));
  } catch (error) {
    logCacheWarning("read", roomId, error);
    return null;
  }
};

export const writeCachedRoomState = async ({ members, roomId, version }) => {
  try {
    await redisSetJson(
      roomStateKey(roomId),
      {
        roomId,
        members,
        version,
        cachedAt: new Date().toISOString(),
      },
      env.redis.roomStateTtlSeconds,
    );
  } catch (error) {
    logCacheWarning("write", roomId, error);
  }
};

export const deleteCachedRoomState = async (roomId) => {
  try {
    await redisDelete(roomStateKey(roomId));
  } catch (error) {
    logCacheWarning("delete", roomId, error);
  }
};
