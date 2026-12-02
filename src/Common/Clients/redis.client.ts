import { createClient } from 'redis'
import { redisConfig } from '../../config/redis.config.js'

const redisClient = createClient({ url: redisConfig })

redisClient.on('error', (err) => console.error('Redis error:', err))

export const connectRedis = async () => {
    if (!redisClient.isOpen) await redisClient.connect()
    console.log('Redis connected')
}

export default redisClient
