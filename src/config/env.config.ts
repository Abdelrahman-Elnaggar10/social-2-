import dotenv from 'dotenv'
import type { SignOptions } from 'jsonwebtoken'

dotenv.config({ path: process.env.NODE_ENV === 'production' ? '.env' : '.dev.env' })

const required = (name: string): string => {
    const value = process.env[name]
    if (!value) throw new Error(`Missing environment variable: ${name}`)
    return value
}

const envConfig = {
    port: Number(process.env.PORT) || 3000,
    database: { uri: required('DB_URI') },
    redis: { url: required('REDIS_URL') },
    email: {
        host: required('EMAIL_HOST'),
        port: Number(process.env.EMAIL_PORT) || 587,
        user: required('EMAIL_USER'),
        pass: required('EMAIL_PASS'),
        from: process.env.EMAIL_FROM || required('EMAIL_USER'),
    },
    encryption: {
        ENCRYPTION_KEY: required('ENCRYPTION_KEY'),
        IV_LENGTH: process.env.IV_LENGTH,
    },
    jwt: {
        user: {
            access: required('JWT_USER_ACCESS_SECRET'),
            refresh: required('JWT_USER_REFRESH_SECRET'),
        },
        admin: {
            access: required('JWT_ADMIN_ACCESS_SECRET'),
            refresh: required('JWT_ADMIN_REFRESH_SECRET'),
        },
        expiresIn: {
            access: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as SignOptions['expiresIn'],
            refresh: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
        },
    },
    google: { clientId: process.env.GOOGLE_CLIENT_ID || '' },
}

export default envConfig
