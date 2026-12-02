import { BadRequestException } from '../../Common/Utils/Errors/exceptions.error.js'

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/

type Body = Record<string, unknown>

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

const throwIfErrors = (errors: string[]) => {
    if (errors.length) throw new BadRequestException('Validation failed', errors, 'VALIDATION_ERROR')
}

const checkEmail = (email: string, errors: string[]) => {
    if (!emailRegex.test(email)) errors.push('email must be a valid email')
}

const checkPassword = (password: string, field: string, errors: string[]) => {
    if (!passwordRegex.test(password)) errors.push(`${field} must be at least 8 characters and contain letters and numbers`)
}

export interface ISignUpDto {
    firstName: string
    lastName: string
    email: string
    password: string
    phone?: string
}

export const signUpDto = (body: Body = {}): ISignUpDto => {
    const errors: string[] = []
    const dto = {
        firstName: str(body.firstName),
        lastName: str(body.lastName),
        email: str(body.email).toLowerCase(),
        password: str(body.password),
        phone: str(body.phone) || undefined,
    }

    if (dto.firstName.length < 2) errors.push('firstName must be at least 2 characters')
    if (dto.lastName.length < 2) errors.push('lastName must be at least 2 characters')
    checkEmail(dto.email, errors)
    checkPassword(dto.password, 'password', errors)
    throwIfErrors(errors)

    return dto
}

export interface IConfirmEmailDto {
    email: string
    otp: string
}

export const confirmEmailDto = (body: Body = {}): IConfirmEmailDto => {
    const errors: string[] = []
    const dto = { email: str(body.email).toLowerCase(), otp: str(body.otp) }

    checkEmail(dto.email, errors)
    if (!/^\d{6}$/.test(dto.otp)) errors.push('otp must be 6 digits')
    throwIfErrors(errors)

    return dto
}

export interface IEmailDto {
    email: string
}

export const emailDto = (body: Body = {}): IEmailDto => {
    const errors: string[] = []
    const dto = { email: str(body.email).toLowerCase() }

    checkEmail(dto.email, errors)
    throwIfErrors(errors)

    return dto
}

export interface ILoginDto {
    email: string
    password: string
}

export const loginDto = (body: Body = {}): ILoginDto => {
    const errors: string[] = []
    const dto = { email: str(body.email).toLowerCase(), password: str(body.password) }

    checkEmail(dto.email, errors)
    if (!dto.password) errors.push('password is required')
    throwIfErrors(errors)

    return dto
}

export interface IRefreshTokenDto {
    refreshToken: string
}

export const refreshTokenDto = (body: Body = {}): IRefreshTokenDto => {
    const dto = { refreshToken: str(body.refreshToken) }
    throwIfErrors(dto.refreshToken ? [] : ['refreshToken is required'])
    return dto
}

export interface IResetPasswordDto {
    email: string
    otp: string
    newPassword: string
}

export const resetPasswordDto = (body: Body = {}): IResetPasswordDto => {
    const errors: string[] = []
    const dto = { email: str(body.email).toLowerCase(), otp: str(body.otp), newPassword: str(body.newPassword) }

    checkEmail(dto.email, errors)
    if (!/^\d{6}$/.test(dto.otp)) errors.push('otp must be 6 digits')
    checkPassword(dto.newPassword, 'newPassword', errors)
    throwIfErrors(errors)

    return dto
}

export interface IGoogleLoginDto {
    idToken: string
}

export const googleLoginDto = (body: Body = {}): IGoogleLoginDto => {
    const dto = { idToken: str(body.idToken) }
    throwIfErrors(dto.idToken ? [] : ['idToken is required'])
    return dto
}
