import mongoose, { Document, Schema } from 'mongoose';

export interface IChapterMessage extends Document {
  chapterId: mongoose.Types.ObjectId;
  senderId: string;
  senderName: string;
  type: 'text' | 'image' | 'voice';
  text?: string;
  mediaUrl?: string;
  durationMs?: number;
  isDeleted?: boolean;
  createdAt?: Date;
}

const ChapterMessageSchema = new Schema<IChapterMessage>(
  {
    chapterId: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    senderId: { type: String, required: true },
    senderName: { type: String, required: true },
    type: { type: String, enum: ['text', 'image', 'voice'], required: true },
    text: { type: String, maxlength: 4000 },
    mediaUrl: { type: String },
    durationMs: { type: Number },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ChapterMessageSchema.index({ chapterId: 1, createdAt: -1 });

if (mongoose.models.ChapterMessage) {
  delete mongoose.models.ChapterMessage;
}

const ChapterMessage = mongoose.model<IChapterMessage>('ChapterMessage', ChapterMessageSchema);
export default ChapterMessage;
