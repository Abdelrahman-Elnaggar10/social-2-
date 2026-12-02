import mongoose, { Schema } from 'mongoose'
import { privacyEnum, providerEnum, roleEnum } from '../../Common/Types/enum.js'
import type { IUser } from '../../Common/Types/interfaces.types.js'

const userSchema = new Schema<IUser>(
    {
        firstName: { type: String, required: true, trim: true, minlength: 2 },
        lastName: { type: String, required: true, trim: true, minlength: 2 },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: {
            type: String,
            required: function (this: IUser) {
                return this.provider === providerEnum.LOCAL
            },
        },
        phone: { type: String },
        bio: { type: String, maxlength: 300 },
        profilePicture: { type: String },
        role: { type: String, enum: Object.values(roleEnum), default: roleEnum.USER },
        provider: { type: String, enum: Object.values(providerEnum), default: providerEnum.LOCAL },
        isEmailVerified: { type: Boolean, default: false },
        privacy: { type: String, enum: Object.values(privacyEnum), default: privacyEnum.PUBLIC },
        followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        following: [{ type: Schema.Types.ObjectId, ref: 'User' }],
        changeCredentialsTime: { type: Date },
    },
    {
        timestamps: true,
        toJSON: {
            transform: (_doc, ret) => {
                const { password, __v, changeCredentialsTime, ...rest } = ret as any
                return rest
            },
        },
    }
)

const userModel = mongoose.models.User || mongoose.model<IUser>('User', userSchema)

export default userModel as mongoose.Model<IUser>
