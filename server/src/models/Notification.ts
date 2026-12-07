import mongoose, { Document, Schema, Types } from 'mongoose';

export type NotificationType =
  | 'MATCH_FOUND'
  | 'CLAIM_SUBMITTED'
  | 'CLAIM_UNDER_REVIEW'
  | 'CLAIM_APPROVED'
  | 'CLAIM_REJECTED'
  | 'ITEM_RETURNED'
  | 'REPORT_STATUS_CHANGED'
  | 'ACCOUNT_APPROVED';

export interface INotification extends Document {
  tenantId: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: Types.ObjectId | null;
  referenceType?: 'REPORT' | 'MATCH' | 'CLAIM' | 'USER' | null;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    type: {
      type: String,
      enum: [
        'MATCH_FOUND',
        'CLAIM_SUBMITTED',
        'CLAIM_UNDER_REVIEW',
        'CLAIM_APPROVED',
        'CLAIM_REJECTED',
        'ITEM_RETURNED',
        'REPORT_STATUS_CHANGED',
        'ACCOUNT_APPROVED'
      ],
      required: true
    },
    title: { type: String, required: true, maxlength: 140 },
    message: { type: String, required: true, maxlength: 500 },
    referenceId: { type: Schema.Types.ObjectId, default: null },
    referenceType: {
      type: String,
      enum: ['REPORT', 'MATCH', 'CLAIM', 'USER', null],
      default: null
    },
    isRead: { type: Boolean, default: false }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'notifications'
  }
);

NotificationSchema.index({ tenantId: 1, userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>(
  'Notification',
  NotificationSchema
);
