import emailClient from '../Clients/email.client.js'
import { emailConfig } from '../../config/email.config.js'
import { otpTypeEnum } from '../Types/enum.js'

class EmailService {
    sendEmail = async ({ to, subject, html }: { to: string; subject: string; html: string }) => {
        return emailClient.sendMail({ from: emailConfig.from, to, subject, html })
    }

    sendOtpEmail = async ({ to, otp, type }: { to: string; otp: string; type: otpTypeEnum }) => {
        const subject = type === otpTypeEnum.CONFIRM_EMAIL ? 'Confirm your email' : 'Reset your password'
        const html = `
            <div style="font-family: Arial, sans-serif">
                <h2>${subject}</h2>
                <p>Your verification code is:</p>
                <h1 style="letter-spacing: 4px">${otp}</h1>
                <p>This code expires in 10 minutes. If you did not request it, ignore this email.</p>
            </div>`
        return this.sendEmail({ to, subject, html })
    }
}

export default new EmailService()
