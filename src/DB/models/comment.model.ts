import mongoose, { Schema } from 'mongoose'
import type { IComment } from '../../Common/Types/interfaces.types.js'

const commentSchema = new Schema<IComment>(
    {
        postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true, index: true },
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        content: { type: String, required: true, trim: true, maxlength: 1000 },
    },
    { timestamps: true }
)

const commentModel = mongoose.models.Comment || mongoose.model<IComment>('Comment', commentSchema)

export default commentModel as mongoose.Model<IComment>
