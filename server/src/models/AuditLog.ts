import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAuditLog extends Document {
  tenantId?: Types.ObjectId | null;
  actorId: Types.ObjectId;
  actorScope: 'PLATFORM' | 'COLLEGE';
  actorRole: 'PLATFORM_ADMIN' | 'COLLEGE_ADMIN' | 'CAMPUS_USER';
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      default: null
    },
    actorId: { type: Schema.Types.ObjectId, required: true },
    actorScope: {
      type: String,
      enum: ['PLATFORM', 'COLLEGE'],
      required: true
    },
    actorRole: {
      type: String,
      enum: ['PLATFORM_ADMIN', 'COLLEGE_ADMIN', 'CAMPUS_USER'],
      required: true
    },
    action: { type: String, required: true, maxlength: 100 },
    targetType: { type: String, required: true, maxlength: 60 },
    targetId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: null }
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'auditlogs'
  }
);

AuditLogSchema.index({ tenantId: 1, createdAt: -1 });
AuditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
