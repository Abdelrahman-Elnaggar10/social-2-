import type { ICommentDocument, IPostDocument, IUserDocument } from '../../Common/Types/interfaces.types.js'
import { ForbiddenException, NotFoundException } from '../../Common/Utils/Errors/exceptions.error.js'
import CommentRepository from '../../DB/Repositories/comment.repository.js'
import type { IPaginationDto } from '../Post/post.dto.js'
import postService from '../Post/post.service.js'
import type { ICommentDto } from './comment.dto.js'

class CommentService {
    private commentRepo = new CommentRepository()

    // the comment must belong to the post in the URL
    private findCommentOrFail = async (post: IPostDocument, commentId: string) => {
        const comment = await this.commentRepo.findDocumentById({ id: commentId })

        if (!comment || !comment.postId.equals(post._id)) {
            throw new NotFoundException('Comment not found', null, 'COMMENT_NOT_FOUND')
        }

        return comment as ICommentDocument
    }

    // ---------- 1) Create Comment ----------
    createComment = async (me: IUserDocument, postId: string, { content }: ICommentDto) => {
        const post = await postService.findPostForViewer(me, postId)

        return this.commentRepo.createDocument({ postId: post._id, userId: me._id, content })
    }

    // ---------- 2) Get Post Comments ----------
    getPostComments = async (me: IUserDocument, postId: string, { page, limit }: IPaginationDto) => {
        const post = await postService.findPostForViewer(me, postId)

        const [comments, total] = await Promise.all([
            this.commentRepo.findPostComments({ postId: post._id, page, limit }),
            this.commentRepo.countPostComments(post._id),
        ])

        return { comments, total, page, limit }
    }

    // ---------- 3) Get Single Comment ----------
    getComment = async (me: IUserDocument, postId: string, commentId: string) => {
        const post = await postService.findPostForViewer(me, postId)

        return this.findCommentOrFail(post, commentId)
    }

    // ---------- 4) Update Comment (comment owner only) ----------
    updateComment = async (me: IUserDocument, postId: string, commentId: string, { content }: ICommentDto) => {
        const post = await postService.getPostOrFail(postId)
        const comment = await this.findCommentOrFail(post, commentId)

        if (!comment.userId.equals(me._id)) {
            throw new ForbiddenException('Only the comment owner can update this comment', null, 'NOT_COMMENT_OWNER')
        }

        return this.commentRepo.updateDocumentById({ id: comment._id, update: { content } })
    }

    // ---------- 5) Delete Comment (comment owner or post owner) ----------
    deleteComment = async (me: IUserDocument, postId: string, commentId: string) => {
        const post = await postService.getPostOrFail(postId)
        const comment = await this.findCommentOrFail(post, commentId)

        const isCommentOwner = comment.userId.equals(me._id)
        const isPostOwner = post.userId.equals(me._id)

        if (!isCommentOwner && !isPostOwner) {
            throw new ForbiddenException('Only the comment owner or the post owner can delete this comment', null, 'NOT_ALLOWED')
        }

        await this.commentRepo.deleteDocumentById(comment._id)
    }
}

export default new CommentService()
