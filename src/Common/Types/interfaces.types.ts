import type { Request } from 'express'
import type { JwtPayload, SignOptions, VerifyOptions } from 'jsonwebtoken'
import type { HydratedDocument, Types } from 'mongoose'
import { privacyEnum, providerEnum, roleEnum, tokenTypeEnum } from './enum.js'

// ---------- User ----------
export interface IUser {
    firstName: string
    lastName: string
    email: string
    password?: string
    phone?: string // encrypted
    bio?: string
    profilePicture?: string
    role: roleEnum
    provider: providerEnum
    isEmailVerified: boolean
    privacy: privacyEnum
    followers: Types.ObjectId[]
    following: Types.ObjectId[]
    changeCredentialsTime?: Date
    createdAt?: Date
    updatedAt?: Date
}

export type IUserDocument = HydratedDocument<IUser>

// ---------- Token ----------
export interface IGenerateTokenPayload {
    payload?: object
    secret?: string
    options?: SignOptions
}

export interface IVerifyTokenPayload {
    token: string
    secret?: string
    options?: VerifyOptions
}

export interface ITokenData extends JwtPayload {
    _id: string
    role: roleEnum
}

export type IVerifyTokenResponse = ITokenData

export interface IDecodeTokenPayload {
    token: string
    tokenType: tokenTypeEnum
}

export interface ISignatures {
    access: string
    refresh: string
}

export interface ISignaturePayload {
    role: string
    tokenType: tokenTypeEnum
}

// ---------- Request ----------
export interface IRequest extends Request {
    user?: IUserDocument
    tokenData?: ITokenData
}

// ---------- Post & Comment ----------
export interface IPost {
    userId: Types.ObjectId
    content: string
    createdAt?: Date
    updatedAt?: Date
}

export type IPostDocument = HydratedDocument<IPost>

export interface IComment {
    postId: Types.ObjectId
    userId: Types.ObjectId
    content: string
    createdAt?: Date
    updatedAt?: Date
}

export type ICommentDocument = HydratedDocument<IComment>
