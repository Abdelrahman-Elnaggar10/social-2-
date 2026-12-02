import { Router } from 'express'
import type { Response } from 'express'
import type { IRequest } from '../../Common/Types/interfaces.types.js'
import { authentication } from '../../Middlewares/authentication.middleware.js'
import { paginationDto } from '../Post/post.dto.js'
import { commentDto } from './comment.dto.js'
import commentService from './comment.service.js'

// mounted on /api/posts/:postId/comments  (mergeParams => we can read req.params.postId)
const commentController = Router({ mergeParams: true })

commentController.use(authentication)

// POST /api/posts/:postId/comments   { "content": "..." }
commentController.post('/', async (req: IRequest, res: Response) => {
    const comment = await commentService.createComment(req.user!, String(req.params.postId), commentDto(req.body))
    res.status(201).json({ message: 'Comment created successfully', data: { comment } })
})

// GET /api/posts/:postId/comments?page=1&limit=10
commentController.get('/', async (req: IRequest, res: Response) => {
    const data = await commentService.getPostComments(req.user!, String(req.params.postId), paginationDto(req.query))
    res.json({ message: 'Comments fetched successfully', data })
})

// GET /api/posts/:postId/comments/:id
commentController.get('/:id', async (req: IRequest, res: Response) => {
    const comment = await commentService.getComment(req.user!, String(req.params.postId), String(req.params.id))
    res.json({ message: 'Comment fetched successfully', data: { comment } })
})

// PATCH /api/posts/:postId/comments/:id   { "content": "..." }
commentController.patch('/:id', async (req: IRequest, res: Response) => {
    const comment = await commentService.updateComment(
        req.user!,
        String(req.params.postId),
        String(req.params.id),
        commentDto(req.body)
    )
    res.json({ message: 'Comment updated successfully', data: { comment } })
})

// DELETE /api/posts/:postId/comments/:id
commentController.delete('/:id', async (req: IRequest, res: Response) => {
    await commentService.deleteComment(req.user!, String(req.params.postId), String(req.params.id))
    res.json({ message: 'Comment deleted successfully' })
})

export default commentController
