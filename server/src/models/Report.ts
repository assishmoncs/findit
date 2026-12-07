import mongoose, { Document, Schema, Types } from 'mongoose';

export type ReportType = 'LOST' | 'FOUND';
export type ReportStatus =
  | 'OPEN'
  | 'RESERVED'
  | 'RETURNED'
  | 'CLOSED'
  | 'FLAGGED'
  | 'EXPIRED';

export const ITEM_CATEGORIES = [
  'ELECTRONICS',
  'ACCESSORIES',
  'ID_CARDS_DOCUMENTS',
  'BAGS_BACKPACKS',
  'KEYS',
  'BOOKS_STATIONERY',
  'CLOTHING',
  'BOTTLES_LUNCHBOX',
  'SPORTS_GEAR',
  'OTHER'
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface IReportImage {
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes?: number;
}

export interface IStatusHistoryEntry {
  status: ReportStatus;
  changedAt: Date;
  changedBy?: Types.ObjectId | null;
  note?: string;
}

export interface IReport extends Document {
  tenantId: Types.ObjectId;
  reporterId: Types.ObjectId;
  submittedByAdminId?: Types.ObjectId | null;
  type: ReportType;
  item: {
    name: string;
    category: ItemCategory;
    colour?: string | null;
    brand?: string | null;
    model?: string | null;
    description: string;
    tags: string[];
  };
  locationId: Types.ObjectId;
  eventDate: Date;
  images: IReportImage[];
  privateVerification?: {
    description?: string | null;
  };
  status: ReportStatus;
  statusHistory: IStatusHistoryEntry[];
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReportImageSchema = new Schema<IReportImage>(
  {
    storagePath: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number }
  },
  { _id: false }
);

const StatusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: {
      type: String,
      enum: ['OPEN', 'RESERVED', 'RETURNED', 'CLOSED', 'FLAGGED', 'EXPIRED'],
      required: true
    },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    note: { type: String, maxlength: 300 }
  },
  { _id: false }
);

const ReportSchema = new Schema<IReport>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true
    },
    reporterId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    submittedByAdminId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    type: {
      type: String,
      enum: ['LOST', 'FOUND'],
      required: true
    },
    item: {
      name: { type: String, required: true, trim: true, maxlength: 140 },
      category: {
        type: String,
        enum: ITEM_CATEGORIES,
        required: true
      },
      colour: { type: String, trim: true, uppercase: true, default: null },
      brand: { type: String, trim: true, default: null },
      model: { type: String, trim: true, default: null },
      description: { type: String, required: true, trim: true, maxlength: 1200 },
      tags: { type: [String], default: [] }
    },
    locationId: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      required: true
    },
    eventDate: { type: Date, required: true },
    images: { type: [ReportImageSchema], default: [] },
    privateVerification: {
      description: { type: String, trim: true, maxlength: 600, default: null }
    },
    status: {
      type: String,
      enum: ['OPEN', 'RESERVED', 'RETURNED', 'CLOSED', 'FLAGGED', 'EXPIRED'],
      default: 'OPEN'
    },
    statusHistory: {
      type: [StatusHistorySchema],
      default: () => [{ status: 'OPEN', changedAt: new Date() }]
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null }
  },
  {
    timestamps: true,
    collection: 'reports'
  }
);

// Compound & text indexes tailored to actual query patterns
ReportSchema.index({ tenantId: 1, type: 1, status: 1 });
ReportSchema.index({ tenantId: 1, 'item.category': 1, eventDate: -1 });
ReportSchema.index({ tenantId: 1, reporterId: 1, createdAt: -1 });
ReportSchema.index({ tenantId: 1, locationId: 1 });
ReportSchema.index(
  {
    'item.name': 'text',
    'item.description': 'text',
    'item.tags': 'text',
    'item.brand': 'text'
  },
  {
    name: 'reports_item_text_idx',
    weights: {
      'item.name': 10,
      'item.tags': 6,
      'item.brand': 4,
      'item.description': 2
    }
  }
);

export const Report = mongoose.model<IReport>('Report', ReportSchema);
