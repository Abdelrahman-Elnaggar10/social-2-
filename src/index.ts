import express from 'express'
import type { Request, Response } from 'express'
import envConfig from './config/env.config.js'
import { connectRedis } from './Common/Clients/redis.client.js'
import { NotFoundException } from './Common/Utils/Errors/exceptions.error.js'
import { connectDB } from './DB/db.connection.js'
import { globalErrorHandler } from './Middlewares/global-error-handler.middleware.js'
import { responseFormatter } from './Middlewares/resposne-formatter.middleware.js'
import authController from './Modules/Auth/auth.controller.js'
import commentController from './Modules/Comment/comment.controller.js'
import postController from './Modules/Post/post.controller.js'
import userController from './Modules/User/user.controller.js'

const bootstrap = async () => {
    const app = express()

    app.use(express.json())
    app.use(responseFormatter)

    app.get('/health', (req: Request, res: Response) => {
        res.json({ message: 'Social app is running' })
    })

    app.use('/api/auth', authController)
    app.use('/api/users', userController)
    // comments are nested under posts, so they are mounted before /api/posts
    app.use('/api/posts/:postId/comments', commentController)
    app.use('/api/posts', postController)

    // 404 for unknown routes
    app.use((req: Request) => {
        throw new NotFoundException(`Route ${req.method} ${req.originalUrl} not found`, null, 'ROUTE_NOT_FOUND')
    })

    app.use(globalErrorHandler)

    await connectDB()
    await connectRedis()

    app.listen(envConfig.port, () => {
        console.log(`Server is running on http://localhost:${envConfig.port}`)
    })
}

bootstrap().catch((err) => {
    console.error('Failed to start the app:', err)
    process.exit(1)
})
