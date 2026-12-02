import type { NextFunction, Response } from 'express'
import tokenService from '../Common/Services/token.service.js'
import { tokenTypeEnum } from '../Common/Types/enum.js'
import type { IRequest } from '../Common/Types/interfaces.types.js'
import { UnauthorizedException } from '../Common/Utils/Errors/exceptions.error.js'

export const authentication = async (req: IRequest, res: Response, next: NextFunction) => {
    const [scheme, token] = (req.headers.authorization || '').split(' ')

    if (scheme !== 'Bearer' || !token) {
        throw new UnauthorizedException('Missing or invalid Authorization header', null, 'UNAUTHORIZED')
    }

    const { user, tokenData } = await tokenService.decodeToken({ token, tokenType: tokenTypeEnum.ACCESS })

    req.user = user
    req.tokenData = tokenData
    next()
}
