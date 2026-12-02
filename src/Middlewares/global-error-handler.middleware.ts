import type { NextFunction, Request, Response } from 'express'
import { AppException } from '../Common/Utils/Errors/app.error.js'

export const globalErrorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500
    let message = 'Internal server error'
    let code = 'INTERNAL_ERROR'
    let details: unknown = null

    if (err instanceof AppException) {
        statusCode = err.statusCode
        message = err.message
        code = err.code
        details = err.details
    } else if (err?.name === 'TokenExpiredError') {
        statusCode = 401
        message = 'Token expired'
        code = 'TOKEN_EXPIRED'
    } else if (err?.name === 'JsonWebTokenError') {
        statusCode = 401
        message = 'Invalid token'
        code = 'INVALID_TOKEN'
    } else if (err?.code === 11000) {
        statusCode = 409
        message = 'Duplicate value'
        code = 'DUPLICATE_KEY'
        details = err.keyValue
    } else if (err?.name === 'ValidationError') {
        statusCode = 400
        message = 'Validation failed'
        code = 'VALIDATION_ERROR'
        details = Object.values(err.errors ?? {}).map((e: any) => e.message)
    } else if (err?.type === 'entity.parse.failed') {
        statusCode = 400
        message = 'Invalid JSON body'
        code = 'INVALID_JSON'
    } else {
        console.error(err)
    }

    res.status(statusCode).json({ success: false, statusCode, message, code, details })
}
