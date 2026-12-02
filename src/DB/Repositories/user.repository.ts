import { ProjectionType, Types } from 'mongoose'
import type { IUser } from '../../Common/Types/interfaces.types.js'
import userModel from '../models/user.model.js'
import BaseRepository from './base.repsitory.js'

const PUBLIC_FIELDS = 'firstName lastName profilePicture privacy'

export default class UserRepository extends BaseRepository<IUser> {
    constructor() {
        super(userModel)
    }

    findByEmail(email: string, projection?: ProjectionType<IUser> | null) {
        return this.findOneDocument({ email: email.toLowerCase() }, projection)
    }

    searchUsers({ keyword, excludeId, page, limit }: { keyword: string; excludeId: Types.ObjectId; page: number; limit: number }) {
        const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const tokens = keyword.split(/\s+/).filter(Boolean)

        const filters = {
            _id: { $ne: excludeId },
            isEmailVerified: true,
            $and: tokens.map((token) => {
                const regex = new RegExp(escape(token), 'i')
                return { $or: [{ firstName: regex }, { lastName: regex }] }
            }),
        }

        return this.model
            .find(filters, PUBLIC_FIELDS)
            .sort({ firstName: 1, lastName: 1 })
            .skip((page - 1) * limit)
            .limit(limit)
    }

    
    suggestUsers({ userId, following, limit }: { userId: Types.ObjectId; following: Types.ObjectId[]; limit: number }) {
        return this.model.aggregate([
            { $match: { _id: { $nin: [userId, ...following] }, isEmailVerified: true } },
            { $addFields: { mutualCount: { $size: { $setIntersection: ['$followers', following] } } } },
            { $sort: { mutualCount: -1, createdAt: -1 } },
            { $limit: limit },
            { $project: { firstName: 1, lastName: 1, profilePicture: 1, privacy: 1, mutualCount: 1 } },
        ])
    }
}
