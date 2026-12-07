import mongoose, { Document, Schema } from 'mongoose';

export type CollegeStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING';
export type RegistrationPolicy = 'OPEN_CODE' | 'DOMAIN_RESTRICTED' | 'ADMIN_APPROVAL';

export interface ICollege extends Document {
  name: string;
  slug: string;
  collegeCode: string;
  emailDomains: string[];
  logoUrl?: string | null;
  campusInfo?: {
    city?: string;
    state?: string;
    address?: string;
    lostAndFoundDesk?: string;
    supportEmail?: string;
    description?: string;
  };
  registrationPolicy: RegistrationPolicy;
  status: CollegeStatus;
  createdAt: Date;
  updatedAt: Date;
}

const CollegeSchema = new Schema<ICollege>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9-]+$/
    },
    collegeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 24
    },
    emailDomains: {
      type: [String],
      default: []
    },
    logoUrl: { type: String, default: null },
    campusInfo: {
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      address: { type: String, trim: true },
      lostAndFoundDesk: { type: String, trim: true },
      supportEmail: { type: String, trim: true },
      description: { type: String, trim: true, maxlength: 500 }
    },
    registrationPolicy: {
      type: String,
      enum: ['OPEN_CODE', 'DOMAIN_RESTRICTED', 'ADMIN_APPROVAL'],
      default: 'OPEN_CODE'
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED', 'PENDING'],
      default: 'ACTIVE'
    }
  },
  {
    timestamps: true,
    collection: 'colleges'
  }
);

export const College = mongoose.model<ICollege>('College', CollegeSchema);
