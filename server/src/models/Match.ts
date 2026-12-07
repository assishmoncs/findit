import mongoose, { Document, Schema, Types } from 'mongoose';

export type MatchStatus = 'SUGGESTED' | 'DISMISSED' | 'CLAIMED' | 'RESOLVED';
export type MatchClassification = 'STRONG' | 'POSSIBLE';

export interface IScoreCriterion {
  earned: number;
  weight: number;
  included: boolean;
  reason: string;
}

export interface IScoreBreakdown {
  category: IScoreCriterion;
  nameSimilarity: IScoreCriterion;
  location: IScoreCriterion;
  dateProximity: IScoreCriterion;
  colour: IScoreCriterion;
  brandModel: IScoreCriterion;
  rawEarned: number;
  maxPossible: number;
  normalizedScore: number;
}

export interface IMatch extends Document {
  tenantId: Types.ObjectId;
  lostReportId: Types.ObjectId;
  foundReportId: Types.ObjectId;
  score: number;
  classification: MatchClassification;
  scoreBreakdown: IScoreBreakdown;
  status: MatchStatus;
  notifiedScore?: number;
  createdAt: Date;
  updatedAt: Date;
}

const CriterionSchema = new Schema<IScoreCriterion>(
  {
    earned: { type: Number, required: true },
    weight: { type: Number, required: true },
    included: { type: Boolean, required: true },
    reason: { type: String, required: true }
  },
  { _id: false }
);

const MatchSchema = new Schema<IMatch>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'College',
      required: true
    },
    lostReportId: {
      type: Schema.Types.ObjectId,
      ref: 'Report',
      required: true
    },
    foundReportId: {
      type: Schema.Types.ObjectId,
      ref: 'Report',
      required: true
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    classification: {
      type: String,
      enum: ['STRONG', 'POSSIBLE'],
      required: true
    },
    scoreBreakdown: {
      category: { type: CriterionSchema, required: true },
      nameSimilarity: { type: CriterionSchema, required: true },
      location: { type: CriterionSchema, required: true },
      dateProximity: { type: CriterionSchema, required: true },
      colour: { type: CriterionSchema, required: true },
      brandModel: { type: CriterionSchema, required: true },
      rawEarned: { type: Number, required: true },
      maxPossible: { type: Number, required: true },
      normalizedScore: { type: Number, required: true }
    },
    status: {
      type: String,
      enum: ['SUGGESTED', 'DISMISSED', 'CLAIMED', 'RESOLVED'],
      default: 'SUGGESTED'
    },
    notifiedScore: { type: Number, default: 0 }
  },
  {
    timestamps: true,
    collection: 'matches'
  }
);

MatchSchema.index(
  { tenantId: 1, lostReportId: 1, foundReportId: 1 },
  { unique: true }
);
MatchSchema.index({ tenantId: 1, score: -1, status: 1 });

export const Match = mongoose.model<IMatch>('Match', MatchSchema);
