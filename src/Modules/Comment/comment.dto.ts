import { BadRequestException } from '../../Common/Utils/Errors/exceptions.error.js'

type Body = Record<string, unknown>

export interface ICommentDto {
    content: string
}

// used for both create and update
export const commentDto = (body: Body = {}): ICommentDto => {
    const content = typeof body.content === 'string' ? body.content.trim() : ''
    const errors: string[] = []

    if (!content) errors.push('content is required')
    else if (content.length > 1000) errors.push('content must be at most 1000 characters')

    if (errors.length) throw new BadRequestException('Validation failed', errors, 'VALIDATION_ERROR')

    return { content }
}
