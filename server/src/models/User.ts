import mongoose, { Document, Schema, Types } from 'mongoose';

export type CollegeUserRole = 'CAMPUS_USER' | 'COLLEGE_ADMIN';
export type UserStatus = 'ACTIVE' | 'PENDING_APPROVAL' | 'SUSPENDED';

export interface IUser extends Document {
  tenantId: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: CollegeUserRole;
  department?: string;
  campusIdNumber?: string;
  phone?: string;
  status: UserStatus;
  resetPasswordTokenHash?: string | null;
  resetPasswordExpiresAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true,
      index: true
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['CAMPUS_USER', 'COLLEGE_ADMIN'],
      default: 'CAMPUS_USER'
    },
    department: { type: String, trim: true, maxlength: 100 },
    campusIdNumber: { type: String, trim: true, maxlength: 40 },
    phone: { type: String, trim: true, maxlength: 24 },
    status: {
      type: String,
      enum: ['ACTIVE', 'PENDING_APPROVAL', 'SUSPENDED'],
      default: 'ACTIVE'
    },
    resetPasswordTokenHash: { type: String, default: null, select: false },
    resetPasswordExpiresAt: { type: Date, default: null, select: false }
  },
  {
    timestamps: true,
    collection: 'users'
  }
);

// Unique email per tenant (same email can exist independently in different colleges)
UserSchema.index({ tenantId: 1, email: 1 }, { unique: true });
UserSchema.index({ tenantId: 1, role: 1, status: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);
