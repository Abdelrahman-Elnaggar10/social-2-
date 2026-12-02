import { HydratedDocument, isValidObjectId, Model, ProjectionType, RootFilterQuery, Types, UpdateQuery } from 'mongoose'
import { BadRequestException } from '../../Common/Utils/Errors/exceptions.error.js'

export default abstract class BaseRepository<TDocument> {
    constructor(protected model: Model<TDocument>) {}

    async createDocument(data: Partial<TDocument>): Promise<HydratedDocument<TDocument>> {
        return (await this.model.create(data as any)) as unknown as HydratedDocument<TDocument>
    }

    findOneDocument(filters: RootFilterQuery<TDocument>, projection?: ProjectionType<TDocument> | null) {
        return this.model.findOne(filters, projection)
    }

    findDocumentById({ id, projection }: { id: string | Types.ObjectId; projection?: ProjectionType<TDocument> | null }) {
        if (!isValidObjectId(id)) throw new BadRequestException('Invalid ObjectId format', null, 'INVALID_ID')
        return this.model.findById(id, projection)
    }

    async updateDocumentById({
        id,
        update,
        projection,
    }: {
        id: string | Types.ObjectId
        update: UpdateQuery<TDocument>
        projection?: ProjectionType<TDocument> | null
    }): Promise<HydratedDocument<TDocument> | null> {
        if (!isValidObjectId(id)) throw new BadRequestException('Invalid ObjectId format', null, 'INVALID_ID')

        const options: any = { new: true, runValidators: true }
        if (projection) options.projection = projection

        return (await this.model.findByIdAndUpdate(id, update, options)) as unknown as HydratedDocument<TDocument> | null
    }

    async deleteDocumentById(id: string | Types.ObjectId): Promise<HydratedDocument<TDocument> | null> {
        if (!isValidObjectId(id)) throw new BadRequestException('Invalid ObjectId format', null, 'INVALID_ID')

        return (await this.model.findByIdAndDelete(id)) as unknown as HydratedDocument<TDocument> | null
    }
}
