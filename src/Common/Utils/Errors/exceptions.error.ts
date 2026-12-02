import { AppException } from './app.error.js'

export class BadRequestException extends AppException {
    constructor(message = 'Bad request', details: unknown = null, code = 'BAD_REQUEST') {
        super(message, 400, details, code)
    }
}

export class UnauthorizedException extends AppException {
    constructor(message = 'Unauthorized', details: unknown = null, code = 'UNAUTHORIZED') {
        super(message, 401, details, code)
    }
}

export class ForbiddenException extends AppException {
    constructor(message = 'Forbidden', details: unknown = null, code = 'FORBIDDEN') {
        super(message, 403, details, code)
    }
}

export class NotFoundException extends AppException {
    constructor(message = 'Not found', details: unknown = null, code = 'NOT_FOUND') {
        super(message, 404, details, code)
    }
}

export class ConflictException extends AppException {
    constructor(message = 'Conflict', details: unknown = null, code = 'CONFLICT') {
        super(message, 409, details, code)
    }
}
