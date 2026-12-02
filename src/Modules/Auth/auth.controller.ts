import { Router } from 'express'
import type { Request, Response } from 'express'
import type { IRequest } from '../../Common/Types/interfaces.types.js'
import { authentication } from '../../Middlewares/authentication.middleware.js'
import {
    confirmEmailDto,
    emailDto,
    googleLoginDto,
    loginDto,
    refreshTokenDto,
    resetPasswordDto,
    signUpDto,
} from './auth.dto.js'
import authService from './auth.service.js'

const authController = Router()

// POST /api/auth/signup
authController.post('/signup', async (req: Request, res: Response) => {
    const user = await authService.signUp(signUpDto(req.body))
    res.status(201).json({ message: 'Account created, check your email for the verification code', data: { user } })
})

// POST /api/auth/confirm-email
authController.post('/confirm-email', async (req: Request, res: Response) => {
    const user = await authService.confirmEmail(confirmEmailDto(req.body))
    res.json({ message: 'Email confirmed successfully', data: { user } })
})

// POST /api/auth/resend-otp
authController.post('/resend-otp', async (req: Request, res: Response) => {
    await authService.resendConfirmEmail(emailDto(req.body))
    res.json({ message: 'If the account exists and is not verified, a new code was sent' })
})

// POST /api/auth/login
authController.post('/login', async (req: Request, res: Response) => {
    const data = await authService.login(loginDto(req.body))
    res.json({ message: 'Logged in successfully', data })
})

// POST /api/auth/google
authController.post('/google', async (req: Request, res: Response) => {
    const data = await authService.googleLogin(googleLoginDto(req.body))
    res.json({ message: 'Logged in with Google successfully', data })
})

// POST /api/auth/refresh-token
authController.post('/refresh-token', async (req: Request, res: Response) => {
    const { refreshToken } = refreshTokenDto(req.body)
    const data = await authService.refreshToken(refreshToken)
    res.json({ message: 'Token refreshed successfully', data })
})

// POST /api/auth/logout  (needs tokenData => IRequest)
authController.post('/logout', authentication, async (req: IRequest, res: Response) => {
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : undefined
    await authService.logout(req.tokenData!, refreshToken)
    res.json({ message: 'Logged out successfully' })
})

// POST /api/auth/forgot-password
authController.post('/forgot-password', async (req: Request, res: Response) => {
    await authService.forgotPassword(emailDto(req.body))
    res.json({ message: 'If the email exists, a reset code was sent' })
})

// POST /api/auth/reset-password
authController.post('/reset-password', async (req: Request, res: Response) => {
    await authService.resetPassword(resetPasswordDto(req.body))
    res.json({ message: 'Password reset successfully, please login again' })
})

export default authController
