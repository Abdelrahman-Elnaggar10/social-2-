import { privacyEnum } from '../../Common/Types/enum.js'
import type { IPostDocument, IUserDocument } from '../../Common/Types/interfaces.types.js'
import { ForbiddenException, NotFoundException } from '../../Common/Utils/Errors/exceptions.error.js'
import CommentRepository from '../../DB/Repositories/comment.repository.js'
import PostRepository from '../../DB/Repositories/post.repository.js'
import UserRepository from '../../DB/Repositories/user.repository.js'
import type { IPaginationDto, IPostContentDto } from './post.dto.js'

class PostService {
    private postRepo = new PostRepository()
    private commentRepo = new CommentRepository()
    private userRepo = new UserRepository()

    // ---------- helpers (also used by the Comment module) ----------
    getPostOrFail = async (postId: string) => {
        const post = await this.postRepo.findDocumentById({ id: postId })
        if (!post) throw new NotFoundException('Post not found', null, 'POST_NOT_FOUND')
        return post as IPostDocument
    }

    // the owner can always see the post, others can't see posts of a private account unless they follow it
    findPostForViewer = async (viewer: IUserDocument, postId: string) => {
        const post = await this.getPostOrFail(postId)
        if (post.userId.equals(viewer._id)) return post

        const owner = await this.userRepo.findDocumentById({ id: post.userId, projection: 'privacy followers' })
        const isFollower = owner?.followers.some((followerId) => followerId.equals(viewer._id)) ?? false

        if (owner?.privacy === privacyEnum.PRIVATE && !isFollower) {
            throw new ForbiddenException('This account is private, follow it to see its posts', null, 'PRIVATE_ACCOUNT')
        }

        return post
    }

    // ---------- 1) Create Post ----------
    createPost = async (me: IUserDocument, { content }: IPostContentDto) => {
        return this.postRepo.createDocument({ userId: me._id, content })
    }

    // ---------- 2) Get All Posts (of the logged-in user) ----------
    getMyPosts = async (me: IUserDocument, { page, limit }: IPaginationDto) => {
        const [posts, total] = await Promise.all([
            this.postRepo.findUserPosts({ userId: me._id, page, limit }),
            this.postRepo.countUserPosts(me._id),
        ])
        return { posts, total, page, limit }
    }

    // ---------- 3) Get Single Post ----------
    getPost = async (me: IUserDocument, postId: string) => {
        return this.findPostForViewer(me, postId)
    }

    // ---------- 4) Update Post (owner only) ----------
    updatePost = async (me: IUserDocument, postId: string, { content }: IPostContentDto) => {
        const post = await this.getPostOrFail(postId)

        if (!post.userId.equals(me._id)) {
            throw new ForbiddenException('Only the post owner can update this post', null, 'NOT_POST_OWNER')
        }

        return this.postRepo.updateDocumentById({ id: post._id, update: { content } })
    }

    // ---------- 5) Delete Post (owner only) ----------
    deletePost = async (me: IUserDocument, postId: string) => {
        const post = await this.getPostOrFail(postId)

        if (!post.userId.equals(me._id)) {
            throw new ForbiddenException('Only the post owner can delete this post', null, 'NOT_POST_OWNER')
        }

        await this.postRepo.deleteDocumentById(post._id)
        await this.commentRepo.deleteByPostId(post._id) // the comments of the post go with it
    }
}

export default new PostService()
