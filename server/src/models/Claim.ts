import mongoose, { Document, Schema, Types } from 'mongoose';

export type ClaimStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED';

export interface IClaim extends Document {
  tenantId: Types.ObjectId;
  matchId?: Types.ObjectId | null;
  lostReportId?: Types.ObjectId | null;
  foundReportId: Types.ObjectId;
  claimantId: Types.ObjectId;
  proofDescription: string;
  status: ClaimStatus;
  reviewNotes?: string | null;
  reviewedBy?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  handoverNotes?: string | null;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ClaimSchema = new Schema<IClaim>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true
    },
    matchId: {
      type: Schema.Types.ObjectId,
      ref: 'Match',
      default: null
    },
    lostReportId: {
      type: Schema.Types.ObjectId,
      ref: 'Report',
      default: null
    },
    foundReportId: {
      type: Schema.Types.ObjectId,
      ref: 'Report',
      required: true
    },
    claimantId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    proofDescription: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1200
    },
    status: {
      type: String,
      enum: [
        'PENDING',
        'UNDER_REVIEW',
        'APPROVED',
        'REJECTED',
        'CANCELLED',
        'COMPLETED'
      ],
      default: 'PENDING'
    },
    reviewNotes: { type: String, trim: true, maxlength: 600, default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    handoverNotes: { type: String, trim: true, maxlength: 600, default: null },
    completedAt: { type: Date, default: null }
  },
  {
    timestamps: true,
    collection: 'claims'
  }
);

ClaimSchema.index({ tenantId: 1, claimantId: 1, createdAt: -1 });
ClaimSchema.index({ tenantId: 1, foundReportId: 1, status: 1 });

export const Claim = mongoose.model<IClaim>('Claim', ClaimSchema);
