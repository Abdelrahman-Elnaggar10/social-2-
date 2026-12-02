import redisClient from '../Clients/redis.client.js'

export const set = async (key: string, value: string, ttlSeconds?: number) => {
    if (ttlSeconds) return redisClient.set(key, value, { EX: ttlSeconds })
    return redisClient.set(key, value)
}

export const get = async (key: string) => redisClient.get(key)

export const del = async (key: string) => redisClient.del(key)

export const incr = async (key: string) => redisClient.incr(key)

export const expire = async (key: string, ttlSeconds: number) => redisClient.expire(key, ttlSeconds)
