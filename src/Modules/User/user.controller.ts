import { Router } from 'express'
import type { Response } from 'express'
import type { IRequest } from '../../Common/Types/interfaces.types.js'
import { authentication } from '../../Middlewares/authentication.middleware.js'
import { changePasswordDto, privacyDto, searchDto, updateProfileDto } from './user.dto.js'
import userService from './user.service.js'

const userController = Router()

// every route in this module needs a valid access token,
// so all handlers read req.user => they use IRequest
userController.use(authentication)

// GET /api/users/me
userController.get('/me', (req: IRequest, res: Response) => {
    res.json({ message: 'Profile fetched successfully', data: { user: userService.getMyProfile(req.user!) } })
})

// PATCH /api/users/me
userController.patch('/me', async (req: IRequest, res: Response) => {
    const user = await userService.updateProfile(req.user!, updateProfileDto(req.body))
    res.json({ message: 'Profile updated successfully', data: { user } })
})

// PATCH /api/users/me/privacy   { "privacy": "public" | "private" }
userController.patch('/me/privacy', async (req: IRequest, res: Response) => {
    const user = await userService.updatePrivacy(req.user!, privacyDto(req.body))
    res.json({ message: 'Privacy updated successfully', data: { user } })
})

// PATCH /api/users/me/password   { oldPassword, newPassword }
userController.patch('/me/password', async (req: IRequest, res: Response) => {
    await userService.changePassword(req.user!, changePasswordDto(req.body))
    res.json({ message: 'Password changed successfully, please login again' })
})

// GET /api/users/search?q=ahmed&page=1&limit=10
userController.get('/search', async (req: IRequest, res: Response) => {
    const data = await userService.search(req.user!, searchDto(req.query))
    res.json({ message: 'Search results', data })
})

// GET /api/users/suggestions
userController.get('/suggestions', async (req: IRequest, res: Response) => {
    const users = await userService.suggestions(req.user!)
    res.json({ message: 'Suggested users', data: { users } })
})

// GET /api/users/:id
userController.get('/:id', async (req: IRequest, res: Response) => {
    const user = await userService.getProfile(req.user!, String(req.params.id))
    res.json({ message: 'Profile fetched successfully', data: { user } })
})

// POST /api/users/:id/follow
userController.post('/:id/follow', async (req: IRequest, res: Response) => {
    await userService.follow(req.user!, String(req.params.id))
    res.json({ message: 'Followed successfully' })
})

// DELETE /api/users/:id/follow
userController.delete('/:id/follow', async (req: IRequest, res: Response) => {
    await userService.unfollow(req.user!, String(req.params.id))
    res.json({ message: 'Unfollowed successfully' })
})

export default userController
