import { Types } from 'mongoose'
import type { IPost } from '../../Common/Types/interfaces.types.js'
import postModel from '../models/post.model.js'
import BaseRepository from './base.repsitory.js'

export default class PostRepository extends BaseRepository<IPost> {
    constructor() {
        super(postModel)
    }

    // newest first
    findUserPosts({ userId, page, limit }: { userId: Types.ObjectId; page: number; limit: number }) {
        return this.model
            .find({ userId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
    }

    countUserPosts(userId: Types.ObjectId) {
        return this.model.countDocuments({ userId })
    }
}
