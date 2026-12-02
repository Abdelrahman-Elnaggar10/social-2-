import { BadRequestException } from '../../Common/Utils/Errors/exceptions.error.js'

type Body = Record<string, unknown>

const throwIfErrors = (errors: string[]) => {
    if (errors.length) throw new BadRequestException('Validation failed', errors, 'VALIDATION_ERROR')
}

// ---------- Create / Update post ----------
export interface IPostContentDto {
    content: string
}

const contentDto = (body: Body = {}): IPostContentDto => {
    const content = typeof body.content === 'string' ? body.content.trim() : ''
    const errors: string[] = []

    if (!content) errors.push('content is required')
    else if (content.length > 5000) errors.push('content must be at most 5000 characters')
    throwIfErrors(errors)

    return { content }
}

export const createPostDto = (body: Body = {}): IPostContentDto => contentDto(body)

export const updatePostDto = (body: Body = {}): IPostContentDto => contentDto(body)

// ---------- Pagination (?page=1&limit=10) ----------
export interface IPaginationDto {
    page: number
    limit: number
}

export const paginationDto = (query: Record<string, unknown> = {}): IPaginationDto => {
    const page = Math.max(parseInt(String(query.page)) || 1, 1)
    const limit = Math.min(Math.max(parseInt(String(query.limit)) || 10, 1), 50)

    return { page, limit }
}
