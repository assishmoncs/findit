import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILocation extends Document {
  tenantId: Types.ObjectId;
  campusName: string;
  building: string;
  area?: string | null;
  parentLocationId?: Types.ObjectId | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LocationSchema = new Schema<ILocation>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true
    },
    campusName: { type: String, required: true, trim: true, maxlength: 100 },
    building: { type: String, required: true, trim: true, maxlength: 100 },
    area: { type: String, trim: true, maxlength: 100, default: null },
    parentLocationId: {
      type: Schema.Types.ObjectId,
      ref: 'Location',
      default: null
    },
    isActive: { type: Boolean, default: true }
  },
  {
    timestamps: true,
    collection: 'locations'
  }
);

LocationSchema.index({ tenantId: 1, campusName: 1, building: 1 });
LocationSchema.index({ tenantId: 1, parentLocationId: 1 });

export const Location = mongoose.model<ILocation>('Location', LocationSchema);
