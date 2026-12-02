import type { NextFunction, Request, Response } from 'express'


export const responseFormatter = (req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res)

    res.json = ((body?: any) => {
        if (body && typeof body === 'object' && 'success' in body) return originalJson(body)

        return originalJson({
            success: res.statusCode < 400,
            statusCode: res.statusCode,
            message: body?.message ?? 'Success',
            data: body?.data ?? null,
        })
    }) as Response['json']

    next()
}
