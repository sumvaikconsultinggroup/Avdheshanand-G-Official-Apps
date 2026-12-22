import mongoose, { Document, Schema } from 'mongoose';

export interface IChapterMember extends Document {
  chapterId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  status: 'pending' | 'active' | 'left' | 'kicked';
  kickedBy?: string;
  kickedAt?: Date;
  joinedAt?: Date;
}

const ChapterMemberSchema = new Schema<IChapterMember>(
  {
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['pending', 'active', 'left', 'kicked'], default: 'pending' },
    kickedBy: { type: String },
    kickedAt: { type: Date },
    joinedAt: { type: Date },
  },
  { timestamps: true }
);

ChapterMemberSchema.index({ chapterId: 1, userId: 1 }, { unique: true });

if (mongoose.models.ChapterMember) {
  delete mongoose.models.ChapterMember;
}

const ChapterMember = mongoose.model<IChapterMember>('ChapterMember', ChapterMemberSchema);
export default ChapterMember;
