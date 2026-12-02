import mongoose from 'mongoose'
import { dbConfig } from '../config/db.config.js'

export const connectDB = async () => {
    await mongoose.connect(dbConfig)
    console.log('MongoDB connected')
}
