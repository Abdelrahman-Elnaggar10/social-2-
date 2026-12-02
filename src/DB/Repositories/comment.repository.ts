import { Types } from 'mongoose'
import type { IComment } from '../../Common/Types/interfaces.types.js'
import commentModel from '../models/comment.model.js'
import BaseRepository from './base.repsitory.js'

export default class CommentRepository extends BaseRepository<IComment> {
    constructor() {
        super(commentModel)
    }

    // newest first
    findPostComments({ postId, page, limit }: { postId: Types.ObjectId; page: number; limit: number }) {
        return this.model
            .find({ postId })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
    }

    countPostComments(postId: Types.ObjectId) {
        return this.model.countDocuments({ postId })
    }

    // used when a post is deleted
    deleteByPostId(postId: Types.ObjectId) {
        return this.model.deleteMany({ postId })
    }
}
