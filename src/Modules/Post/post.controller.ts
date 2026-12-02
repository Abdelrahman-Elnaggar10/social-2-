import { Router } from 'express'
import type { Response } from 'express'
import type { IRequest } from '../../Common/Types/interfaces.types.js'
import { authentication } from '../../Middlewares/authentication.middleware.js'
import { createPostDto, paginationDto, updatePostDto } from './post.dto.js'
import postService from './post.service.js'

const postController = Router()

// every route in this module needs a valid access token
postController.use(authentication)

// POST /api/posts   { "content": "..." }
postController.post('/', async (req: IRequest, res: Response) => {
    const post = await postService.createPost(req.user!, createPostDto(req.body))
    res.status(201).json({ message: 'Post created successfully', data: { post } })
})

// GET /api/posts?page=1&limit=10   (posts of the logged-in user)
postController.get('/', async (req: IRequest, res: Response) => {
    const data = await postService.getMyPosts(req.user!, paginationDto(req.query))
    res.json({ message: 'Posts fetched successfully', data })
})

// GET /api/posts/:id
postController.get('/:id', async (req: IRequest, res: Response) => {
    const post = await postService.getPost(req.user!, String(req.params.id))
    res.json({ message: 'Post fetched successfully', data: { post } })
})

// PATCH /api/posts/:id   { "content": "..." }
postController.patch('/:id', async (req: IRequest, res: Response) => {
    const post = await postService.updatePost(req.user!, String(req.params.id), updatePostDto(req.body))
    res.json({ message: 'Post updated successfully', data: { post } })
})

// DELETE /api/posts/:id
postController.delete('/:id', async (req: IRequest, res: Response) => {
    await postService.deletePost(req.user!, String(req.params.id))
    res.json({ message: 'Post deleted successfully' })
})

export default postController
