import mongoose, { Document, Schema } from 'mongoose';

export interface IChapter extends Document {
  title: string;
  description?: string;
  coverImage?: string;
  status: 'active' | 'archived';
  joinMode: 'open' | 'approval';
  createdBy?: string;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const ChapterSchema = new Schema<IChapter>(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000 },
    coverImage: { type: String },
    status: { type: String, enum: ['active', 'archived'], default: 'active' },
    joinMode: { type: String, enum: ['open', 'approval'], default: 'approval' },
    createdBy: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ChapterSchema.index({ status: 1, isDeleted: 1, createdAt: -1 });

if (mongoose.models.Chapter) {
  delete mongoose.models.Chapter;
}

const Chapter = mongoose.model<IChapter>('Chapter', ChapterSchema);
export default Chapter;
