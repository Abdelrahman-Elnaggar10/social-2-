import crypto from 'node:crypto'
import bcrypt from 'bcrypt'
import envConfig from '../../config/env.config.js'

const ENCRYPTION_KEY = Buffer.from(envConfig.encryption.ENCRYPTION_KEY, 'hex')
const IV_LENGTH = envConfig.encryption.IV_LENGTH ? parseInt(envConfig.encryption.IV_LENGTH) : 16

class SecurityService {
    encrypt = (plainText: string): string => {
        const iv = crypto.randomBytes(IV_LENGTH)

        const cipherObject = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv)

        let cipherText = cipherObject.update(plainText, 'utf-8', 'hex')
        cipherText += cipherObject.final('hex')

        return `${iv.toString('hex')}:${cipherText}`
    }

    decrypt = (fullCipher: string): string => {
        const [iv, originalCipher] = fullCipher.split(':')

        const bufferedIV = Buffer.from(iv as string, 'hex')

        const decipherObject = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, bufferedIV)

        let plainText = decipherObject.update(originalCipher as string, 'hex', 'utf-8')
        plainText += decipherObject.final('utf-8')

        return plainText
    }

    hash = (plainText: string): Promise<string> => {
        return bcrypt.hash(plainText, 10)
    }

    compareTwoHashes = (hash: string, plainText: string): Promise<boolean> => {
        return bcrypt.compare(plainText, hash)
    }

    generateOtp = (): string => {
        return crypto.randomInt(100000, 1000000).toString()
    }
}

export default new SecurityService()
