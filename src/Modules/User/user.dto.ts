import { privacyEnum } from '../../Common/Types/enum.js'
import { BadRequestException } from '../../Common/Utils/Errors/exceptions.error.js'

type Body = Record<string, unknown>

const throwIfErrors = (errors: string[]) => {
    if (errors.length) throw new BadRequestException('Validation failed', errors, 'VALIDATION_ERROR')
}

const isString = (value: unknown): value is string => typeof value === 'string'

export interface IUpdateProfileDto {
    firstName?: string
    lastName?: string
    bio?: string
    phone?: string
    profilePicture?: string
}

export const updateProfileDto = (body: Body = {}): IUpdateProfileDto => {
    const errors: string[] = []
    const dto: IUpdateProfileDto = {}

    for (const field of ['firstName', 'lastName', 'bio', 'phone', 'profilePicture'] as const) {
        if (body[field] === undefined) continue
        if (!isString(body[field])) {
            errors.push(`${field} must be a string`)
            continue
        }
        dto[field] = (body[field] as string).trim()
    }

    if (dto.firstName !== undefined && dto.firstName.length < 2) errors.push('firstName must be at least 2 characters')
    if (dto.lastName !== undefined && dto.lastName.length < 2) errors.push('lastName must be at least 2 characters')
    if (dto.bio !== undefined && dto.bio.length > 300) errors.push('bio must be at most 300 characters')
    if (Object.keys(dto).length === 0 && errors.length === 0) errors.push('send at least one field to update')
    throwIfErrors(errors)

    return dto
}

export interface IPrivacyDto {
    privacy: privacyEnum
}

export const privacyDto = (body: Body = {}): IPrivacyDto => {
    const privacy = body.privacy
    throwIfErrors(
        Object.values(privacyEnum).includes(privacy as privacyEnum) ? [] : [`privacy must be one of: ${Object.values(privacyEnum).join(', ')}`]
    )
    return { privacy: privacy as privacyEnum }
}

export interface IChangePasswordDto {
    oldPassword: string
    newPassword: string
}

export const changePasswordDto = (body: Body = {}): IChangePasswordDto => {
    const errors: string[] = []
    const oldPassword = isString(body.oldPassword) ? body.oldPassword : ''
    const newPassword = isString(body.newPassword) ? body.newPassword.trim() : ''

    if (!oldPassword) errors.push('oldPassword is required')
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(newPassword)) {
        errors.push('newPassword must be at least 8 characters and contain letters and numbers')
    }
    if (oldPassword && oldPassword === newPassword) errors.push('newPassword must be different from oldPassword')
    throwIfErrors(errors)

    return { oldPassword, newPassword }
}

export interface ISearchDto {
    keyword: string
    page: number
    limit: number
}

export const searchDto = (query: Record<string, unknown> = {}): ISearchDto => {
    const keyword = isString(query.q) ? query.q.trim() : ''
    const page = Math.max(parseInt(String(query.page)) || 1, 1)
    const limit = Math.min(Math.max(parseInt(String(query.limit)) || 10, 1), 50)

    throwIfErrors(keyword.length >= 2 ? [] : ['q must be at least 2 characters'])

    return { keyword, page, limit }
}
