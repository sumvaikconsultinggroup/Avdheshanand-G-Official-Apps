import mongoose, { Document, Schema } from 'mongoose';

export interface IOfflineDiksha extends Document {
  registrationType?: string;
  status?: string;
  fullName?: string;
  dateOfBirth?: Date;
  anniversaryDate?: Date;
  occupation?: string;
  gender?: string;
  nationality?: string;
  mobileNumber?: string;
  email?: string;
  whatsappNumber?: string;
  aadhaarNumber?: string;
  aadhaarDocument?: string;
  passportNumber?: string;
  passportDocument?: string;
  recentPhoto?: string;
  photoSource?: string;
  spiritualIntent?: string;
  spiritualPath?: string;
  previousDiksha?: string;
  dikshaYear?: number;
  dikshaPlace?: string;
  spiritualName?: string;
  currentCity?: string;
  message?: string;
  adminNotes?: string;
  registrationDate?: Date;
  isDeleted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const OfflineDikshaSchema = new Schema<IOfflineDiksha>(
  {
    registrationType: String,
    status: String,
    fullName: String,
    dateOfBirth: Date,
    anniversaryDate: Date,
    occupation: String,
    gender: String,
    nationality: String,
    mobileNumber: String,
    email: String,
    whatsappNumber: String,
    aadhaarNumber: String,
    aadhaarDocument: String,
    passportNumber: String,
    passportDocument: String,
    recentPhoto: String,
    photoSource: String,
    spiritualIntent: String,
    spiritualPath: String,
    previousDiksha: String,
    dikshaYear: Number,
    dikshaPlace: String,
    spiritualName: String,
    currentCity: String,
    message: String,
    adminNotes: String,
    registrationDate: Date,
    isDeleted: { type: Boolean, default: false },
  },
  { collection: 'offlinedikshas', timestamps: true, strict: false }
);

if (mongoose.models.OfflineDiksha) {
  delete mongoose.models.OfflineDiksha;
}

const OfflineDiksha = mongoose.model<IOfflineDiksha>('OfflineDiksha', OfflineDikshaSchema);

export default OfflineDiksha;
