import nodemailer from 'nodemailer'
import { emailConfig } from '../../config/email.config.js'

const emailClient = nodemailer.createTransport({
    host: emailConfig.host,
    port: emailConfig.port,
    secure: emailConfig.port === 465,
    auth: { user: emailConfig.user, pass: emailConfig.pass },
})

export default emailClient
