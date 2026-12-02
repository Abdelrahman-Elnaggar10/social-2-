import securityService from '../../Common/Services/security.service.js'
import { privacyEnum, providerEnum } from '../../Common/Types/enum.js'
import type { IUserDocument } from '../../Common/Types/interfaces.types.js'
import { BadRequestException, NotFoundException } from '../../Common/Utils/Errors/exceptions.error.js'
import UserRepository from '../../DB/Repositories/user.repository.js'
import type { IChangePasswordDto, IPrivacyDto, ISearchDto, IUpdateProfileDto } from './user.dto.js'

class UserService {
    private userRepo = new UserRepository()

    private toPublicProfile = (user: IUserDocument) => ({
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        profilePicture: user.profilePicture,
        privacy: user.privacy,
        followersCount: user.followers.length,
        followingCount: user.following.length,
    })

    private toFullProfile = (user: IUserDocument) => ({
        ...this.toPublicProfile(user),
        email: user.email,
        bio: user.bio,
        createdAt: user.createdAt,
    })

    private toOwnerProfile = (user: IUserDocument) => ({
        ...this.toFullProfile(user),
        phone: user.phone ? securityService.decrypt(user.phone) : undefined,
        provider: user.provider,
        isEmailVerified: user.isEmailVerified,
    })

    private findUserOrFail = async (id: string) => {
        const user = await this.userRepo.findDocumentById({ id, projection: '-password' })
        if (!user) throw new NotFoundException('User not found', null, 'USER_NOT_FOUND')
        return user as IUserDocument
    }

    getMyProfile = (me: IUserDocument) => this.toOwnerProfile(me)

    getProfile = async (me: IUserDocument, id: string) => {
        const user = await this.findUserOrFail(id)

        const isOwner = user._id.equals(me._id)
        const isFollowing = user.followers.some((followerId) => followerId.equals(me._id))

        if (isOwner) return this.toOwnerProfile(user)

        if (user.privacy === privacyEnum.PRIVATE && !isFollowing) {
            return { ...this.toPublicProfile(user), isFollowing, isRestricted: true }
        }

        return { ...this.toFullProfile(user), isFollowing, isRestricted: false }
    }

    updateProfile = async (me: IUserDocument, dto: IUpdateProfileDto) => {
        const { phone, ...rest } = dto
        const update: Record<string, unknown> = { ...rest }
        if (phone !== undefined) update.phone = phone ? securityService.encrypt(phone) : undefined

        const user = await this.userRepo.updateDocumentById({ id: me._id, update, projection: '-password' })
        return this.toOwnerProfile(user as IUserDocument)
    }

    follow = async (me: IUserDocument, targetId: string) => {
        const target = await this.findUserOrFail(targetId)
        if (target._id.equals(me._id)) throw new BadRequestException('You cannot follow yourself', null, 'INVALID_ACTION')

        await this.userRepo.updateDocumentById({ id: me._id, update: { $addToSet: { following: target._id } } })
        await this.userRepo.updateDocumentById({ id: target._id, update: { $addToSet: { followers: me._id } } })
    }

    unfollow = async (me: IUserDocument, targetId: string) => {
        const target = await this.findUserOrFail(targetId)

        await this.userRepo.updateDocumentById({ id: me._id, update: { $pull: { following: target._id } } })
        await this.userRepo.updateDocumentById({ id: target._id, update: { $pull: { followers: me._id } } })
    }

    search = async (me: IUserDocument, { keyword, page, limit }: ISearchDto) => {
        const users = await this.userRepo.searchUsers({ keyword, excludeId: me._id, page, limit })
        return { users, page, limit }
    }

    suggestions = async (me: IUserDocument) => {
        return this.userRepo.suggestUsers({ userId: me._id, following: me.following, limit: 10 })
    }

    updatePrivacy = async (me: IUserDocument, { privacy }: IPrivacyDto) => {
        const user = await this.userRepo.updateDocumentById({ id: me._id, update: { privacy }, projection: '-password' })
        return this.toOwnerProfile(user as IUserDocument)
    }

    changePassword = async (me: IUserDocument, { oldPassword, newPassword }: IChangePasswordDto) => {
        const user = await this.userRepo.findDocumentById({ id: me._id, projection: 'password provider' })

        if (!user || user.provider !== providerEnum.LOCAL || !user.password) {
            throw new BadRequestException('This account has no password (Google sign-in)', null, 'NO_PASSWORD')
        }

        const isValid = await securityService.compareTwoHashes(user.password, oldPassword)
        if (!isValid) throw new BadRequestException('Old password is incorrect', null, 'INVALID_PASSWORD')

        await this.userRepo.updateDocumentById({
            id: me._id,
            update: { password: await securityService.hash(newPassword), changeCredentialsTime: new Date() },
        })
    }
}

export default new UserService()
