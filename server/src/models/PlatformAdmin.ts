import mongoose, { Document, Schema } from 'mongoose';

export interface IPlatformAdmin extends Document {
  name: string;
  email: string;
  passwordHash: string;
  status: 'ACTIVE' | 'SUSPENDED';
  lastLoginAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const PlatformAdminSchema = new Schema<IPlatformAdmin>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    passwordHash: { type: String, required: true, select: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE'
    },
    lastLoginAt: { type: Date, default: null }
  },
  {
    timestamps: true,
    collection: 'platformadmins'
  }
);

export const PlatformAdmin = mongoose.model<IPlatformAdmin>(
  'PlatformAdmin',
  PlatformAdminSchema
);
