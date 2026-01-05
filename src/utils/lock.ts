import IORedis from 'ioredis';
import { redisConfig } from '../config/redis';

// We reuse the Redis connection config but create a new client for locking
const redis = new IORedis(redisConfig);

const LOCK_TTL_MS = 5000; // 5 seconds lock duration

export const acquireLock = async (resourceId: string): Promise<boolean> => {
    const key = `lock:${resourceId}`;
    // SET NX PX currently is the standard way to implement a simple lock in Redis
    const result = await redis.set(key, 'locked', 'PX', LOCK_TTL_MS, 'NX');
    return result === 'OK';
};

export const releaseLock = async (resourceId: string): Promise<void> => {
    const key = `lock:${resourceId}`;
    await redis.del(key);
};
