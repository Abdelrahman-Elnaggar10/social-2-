import mongoose, { Schema } from 'mongoose'
import type { IPost } from '../../Common/Types/interfaces.types.js'

const postSchema = new Schema<IPost>(
    {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        content: { type: String, required: true, trim: true, maxlength: 5000 },
    },
    { timestamps: true }
)

const postModel = mongoose.models.Post || mongoose.model<IPost>('Post', postSchema)

export default postModel as mongoose.Model<IPost>
