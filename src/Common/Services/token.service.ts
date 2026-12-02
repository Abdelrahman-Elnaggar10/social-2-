import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import envConfig from '../../config/env.config.js'
import UserRepository from '../../DB/Repositories/user.repository.js'
import { roleEnum, tokenTypeEnum } from '../Types/enum.js'
import type {
    IDecodeTokenPayload,
    IGenerateTokenPayload,
    ISignaturePayload,
    ISignatures,
    ITokenData,
    IUserDocument,
    IVerifyTokenPayload,
    IVerifyTokenResponse,
} from '../Types/interfaces.types.js'
import { BadRequestException, UnauthorizedException } from '../Utils/Errors/exceptions.error.js'
import { get, set } from './redis.service.js'

class TokenService {
    private userRepo = new UserRepository()
    private jwtConfig = envConfig.jwt

    // Single Source Of Truth
    generateToken = ({ payload = {}, secret = '', options = {} }: IGenerateTokenPayload): string => {
        return jwt.sign(payload, secret, options)
    }

    verifyToken = ({ token, secret = '', options = {} }: IVerifyTokenPayload): IVerifyTokenResponse => {
        return jwt.verify(token, secret, options) as unknown as IVerifyTokenResponse
    }

    detectRoleSecrets = (role: string): ISignatures => {
        let signatures: ISignatures

        if (role === roleEnum.USER) {
            signatures = this.jwtConfig.user
        } else if (role === roleEnum.ADMIN || role === roleEnum.SUPER_ADMIN) {
            signatures = this.jwtConfig.admin
        } else {
            throw new BadRequestException('Invalid role', null, 'INVALID_ROLE')
        }

        return signatures
    }

    getSignatureByRoleAndType = ({ role, tokenType }: ISignaturePayload): string => {
        const roleSignatures = this.detectRoleSecrets(role)

        switch (tokenType) {
            case tokenTypeEnum.ACCESS:
                return roleSignatures.access
            case tokenTypeEnum.REFRESH:
                return roleSignatures.refresh
            default:
                throw new BadRequestException('Invalid token type', null, 'INVALID_TOKEN_TYPE')
        }
    }

    createLoginCredentials = (user: IUserDocument) => {
        const signatures = this.detectRoleSecrets(user.role)
        const payload = { _id: user._id.toString(), role: user.role }

        const accessToken = this.generateToken({
            payload,
            secret: signatures.access,
            options: { expiresIn: this.jwtConfig.expiresIn.access, jwtid: randomUUID() },
        })

        const refreshToken = this.generateToken({
            payload,
            secret: signatures.refresh,
            options: { expiresIn: this.jwtConfig.expiresIn.refresh, jwtid: randomUUID() },
        })

        return { accessToken, refreshToken }
    }

    decodeToken = async ({ token, tokenType }: IDecodeTokenPayload) => {
        // decode token to get the role
        const data = jwt.decode(token) as { role?: string } | null
        const role = data?.role
        if (!role) throw new BadRequestException('Role not found in token', null, 'MISSING_ROLE')

        const signature = this.getSignatureByRoleAndType({ role, tokenType })
        const decodedData = this.verifyToken({ token, secret: signature })

        const isTokenBlackListed = await get(`bl_${tokenType}_${decodedData.jti}`)
        if (isTokenBlackListed) {
            throw new UnauthorizedException('This token is revoked, try to re-login', null, 'UNAUTHORIZED')
        }

        const user = await this.userRepo.findDocumentById({ id: decodedData._id, projection: '-password' })
        if (!user) throw new UnauthorizedException('User not found', null, 'UNAUTHORIZED')

        if (user.changeCredentialsTime && (decodedData.iat ?? 0) < Math.floor(user.changeCredentialsTime.getTime() / 1000)) {
            throw new UnauthorizedException('Credentials changed, try to re-login', null, 'UNAUTHORIZED')
        }

        return { user: user as IUserDocument, tokenData: decodedData }
    }

    revokeToken = async (tokenData: ITokenData, tokenType: tokenTypeEnum) => {
        const ttl = (tokenData.exp ?? 0) - Math.floor(Date.now() / 1000)
        if (ttl > 0) await set(`bl_${tokenType}_${tokenData.jti}`, '1', ttl)
    }
}

export default new TokenService()
