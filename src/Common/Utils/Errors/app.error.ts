export class AppException extends Error {
    constructor(
        message: string,
        public statusCode: number = 500,
        public details: unknown = null,
        public code: string = 'INTERNAL_ERROR'
    ) {
        super(message)
        this.name = new.target.name
        Error.captureStackTrace(this, this.constructor)
    }
}
