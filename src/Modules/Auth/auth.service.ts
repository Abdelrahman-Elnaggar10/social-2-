import { OAuth2Client } from 'google-auth-library'
import envConfig from '../../config/env.config.js'
import emailService from '../../Common/Services/email.service.js'
import { del, expire, get, incr, set } from '../../Common/Services/redis.service.js'
import securityService from '../../Common/Services/security.service.js'
import tokenService from '../../Common/Services/token.service.js'
import { otpTypeEnum, providerEnum, roleEnum, tokenTypeEnum } from '../../Common/Types/enum.js'
import type { ITokenData, IUserDocument } from '../../Common/Types/interfaces.types.js'
import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    UnauthorizedException,
} from '../../Common/Utils/Errors/exceptions.error.js'
import UserRepository from '../../DB/Repositories/user.repository.js'
import type {
    IConfirmEmailDto,
    IEmailDto,
    IGoogleLoginDto,
    ILoginDto,
    IResetPasswordDto,
    ISignUpDto,
} from './auth.dto.js'

const OTP_TTL = 10 * 60 // 10 minutes
const OTP_COOLDOWN = 60 // 1 minute between two codes
const OTP_MAX_TRIES = 5

class AuthService {
    private userRepo = new UserRepository()
    private googleClient = new OAuth2Client(envConfig.google.clientId)

    // ---------- OTP helpers (stored hashed in Redis) ----------
    private sendOtp = async (email: string, type: otpTypeEnum) => {
        const cooldownKey = `otp_cooldown_${type}_${email}`
        if (await get(cooldownKey)) {
            throw new BadRequestException('Please wait a minute before requesting a new code', null, 'OTP_COOLDOWN')
        }

        const otp = securityService.generateOtp()
        await set(`otp_${type}_${email}`, await securityService.hash(otp), OTP_TTL)
        await del(`otp_tries_${type}_${email}`)
        await set(cooldownKey, '1', OTP_COOLDOWN)

        await emailService.sendOtpEmail({ to: email, otp, type })
    }

    private verifyOtp = async (email: string, otp: string, type: otpTypeEnum) => {
        const triesKey = `otp_tries_${type}_${email}`
        const tries = await incr(triesKey)
        if (tries === 1) await expire(triesKey, OTP_TTL)
        if (tries > OTP_MAX_TRIES) {
            throw new BadRequestException('Too many attempts, request a new code', null, 'OTP_TOO_MANY_ATTEMPTS')
        }

        const hashedOtp = await get(`otp_${type}_${email}`)
        if (!hashedOtp) throw new BadRequestException('Code expired or not found', null, 'OTP_EXPIRED')

        const isValid = await securityService.compareTwoHashes(hashedOtp, otp)
        if (!isValid) throw new BadRequestException('Invalid code', null, 'OTP_INVALID')

        await del(`otp_${type}_${email}`)
        await del(triesKey)
    }

    // ---------- 1) Registration & Email Verification ----------
    signUp = async (dto: ISignUpDto) => {
        const exists = await this.userRepo.findByEmail(dto.email, '_id')
        if (exists) throw new ConflictException('Email already exists', null, 'EMAIL_EXISTS')

        const user = await this.userRepo.createDocument({
            firstName: dto.firstName,
            lastName: dto.lastName,
            email: dto.email,
            password: await securityService.hash(dto.password),
            phone: dto.phone ? securityService.encrypt(dto.phone) : undefined,
            provider: providerEnum.LOCAL,
            role: roleEnum.USER,
        })

        await this.sendOtp(user.email, otpTypeEnum.CONFIRM_EMAIL)

        return user
    }

    confirmEmail = async ({ email, otp }: IConfirmEmailDto) => {
        const user = await this.userRepo.findByEmail(email, '_id isEmailVerified')
        if (!user) throw new BadRequestException('Invalid email or code', null, 'OTP_INVALID')
        if (user.isEmailVerified) throw new BadRequestException('Email already verified', null, 'ALREADY_VERIFIED')

        await this.verifyOtp(email, otp, otpTypeEnum.CONFIRM_EMAIL)

        return this.userRepo.updateDocumentById({ id: user._id, update: { isEmailVerified: true } })
    }

    resendConfirmEmail = async ({ email }: IEmailDto) => {
        const user = await this.userRepo.findByEmail(email, '_id isEmailVerified')
        // same response whether the user exists or not (no email enumeration)
        if (user && !user.isEmailVerified) await this.sendOtp(email, otpTypeEnum.CONFIRM_EMAIL)
    }

    // ---------- 2) Login & Session Generation ----------
    login = async ({ email, password }: ILoginDto) => {
        const user = await this.userRepo.findByEmail(email)

        const isValid =
            user && user.provider === providerEnum.LOCAL && user.password
                ? await securityService.compareTwoHashes(user.password, password)
                : false
        if (!user || !isValid) throw new UnauthorizedException('Invalid email or password', null, 'INVALID_CREDENTIALS')

        if (!user.isEmailVerified) throw new ForbiddenException('Please confirm your email first', null, 'EMAIL_NOT_VERIFIED')

        return { user, ...tokenService.createLoginCredentials(user) }
    }

    // ---------- 3) Token Refreshing & Revocation ----------
    refreshToken = async (refreshToken: string) => {
        const { user, tokenData } = await tokenService.decodeToken({ token: refreshToken, tokenType: tokenTypeEnum.REFRESH })

        // rotation: the old refresh token can't be used again
        await tokenService.revokeToken(tokenData, tokenTypeEnum.REFRESH)

        return tokenService.createLoginCredentials(user)
    }

    logout = async (accessTokenData: ITokenData, refreshToken?: string) => {
        await tokenService.revokeToken(accessTokenData, tokenTypeEnum.ACCESS)

        if (refreshToken) {
            const { tokenData } = await tokenService.decodeToken({ token: refreshToken, tokenType: tokenTypeEnum.REFRESH })
            await tokenService.revokeToken(tokenData, tokenTypeEnum.REFRESH)
        }
    }

    // ---------- 4) Password Reset Flow (OTP) ----------
    forgotPassword = async ({ email }: IEmailDto) => {
        const user = await this.userRepo.findByEmail(email, '_id provider')
        // same response whether the user exists or not (no email enumeration)
        if (user && user.provider === providerEnum.LOCAL) await this.sendOtp(email, otpTypeEnum.RESET_PASSWORD)
    }

    resetPassword = async ({ email, otp, newPassword }: IResetPasswordDto) => {
        const user = await this.userRepo.findByEmail(email, '_id provider')
        if (!user || user.provider !== providerEnum.LOCAL) {
            throw new BadRequestException('Invalid email or code', null, 'OTP_INVALID')
        }

        await this.verifyOtp(email, otp, otpTypeEnum.RESET_PASSWORD)

        // changeCredentialsTime => all old tokens become invalid
        await this.userRepo.updateDocumentById({
            id: user._id,
            update: { password: await securityService.hash(newPassword), changeCredentialsTime: new Date() },
        })
    }

    // ---------- 5) OAuth 2.0 (Google sign-in) ----------
    googleLogin = async ({ idToken }: IGoogleLoginDto) => {
        const ticket = await this.googleClient
            .verifyIdToken({ idToken, audience: envConfig.google.clientId })
            .catch(() => null)
        const payload = ticket?.getPayload()

        if (!payload?.email || !payload.email_verified) {
            throw new UnauthorizedException('Invalid Google token', null, 'INVALID_GOOGLE_TOKEN')
        }

        let user: IUserDocument | null = await this.userRepo.findByEmail(payload.email)

        if (!user) {
            user = await this.userRepo.createDocument({
                firstName: payload.given_name || 'User',
                lastName: payload.family_name || 'Google',
                email: payload.email,
                profilePicture: payload.picture,
                provider: providerEnum.GOOGLE,
                role: roleEnum.USER,
                isEmailVerified: true,
            })
        }

        return { user, ...tokenService.createLoginCredentials(user) }
    }
}

export default new AuthService()
