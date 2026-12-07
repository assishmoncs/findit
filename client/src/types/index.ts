export type UserRole = 'PLATFORM_ADMIN' | 'COLLEGE_ADMIN' | 'CAMPUS_USER';
export type ReportType = 'LOST' | 'FOUND';
export type ReportStatus = 'OPEN' | 'RESERVED' | 'RETURNED' | 'CLOSED' | 'FLAGGED' | 'EXPIRED';
export type MatchStatus = 'SUGGESTED' | 'DISMISSED' | 'CLAIMED' | 'RESOLVED';
export type ClaimStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export const ITEM_CATEGORIES = [
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'ACCESSORIES', label: 'Accessories & Wallets' },
  { value: 'ID_CARDS_DOCUMENTS', label: 'ID Cards & Documents' },
  { value: 'BAGS_BACKPACKS', label: 'Bags & Backpacks' },
  { value: 'KEYS', label: 'Keys & Keychains' },
  { value: 'BOOKS_STATIONERY', label: 'Books & Stationery' },
  { value: 'CLOTHING', label: 'Clothing & Footwear' },
  { value: 'BOTTLES_LUNCHBOX', label: 'Bottles & Lunchboxes' },
  { value: 'SPORTS_GEAR', label: 'Sports Gear' },
  { value: 'OTHER', label: 'Other' }
] as const;

export interface CollegeSummary {
  _id: string;
  name: string;
  slug: string;
  collegeCode: string;
  emailDomains?: string[];
  logoUrl?: string | null;
  registrationPolicy?: 'OPEN_CODE' | 'DOMAIN_RESTRICTED' | 'ADMIN_APPROVAL';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  campusInfo?: {
    city?: string;
    state?: string;
    address?: string;
    lostAndFoundDesk?: string;
    supportEmail?: string;
    description?: string;
  };
  stats?: {
    users: number;
    reports: number;
    returned: number;
  };
  createdAt?: string;
}

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  scope?: 'PLATFORM' | 'COLLEGE';
  status?: string;
  department?: string;
  campusIdNumber?: string;
  phone?: string;
  tenantId?: string;
}

export interface LocationItem {
  _id: string;
  tenantId: string;
  campusName: string;
  building: string;
  area?: string | null;
  parentLocationId?: string | null;
  isActive: boolean;
}

export interface ReportImage {
  storagePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes?: number;
}

export interface ReportItem {
  _id: string;
  tenantId: string;
  reporterId: { _id: string; name: string; department?: string; email?: string } | string;
  submittedByAdminId?: string | null;
  type: ReportType;
  item: {
    name: string;
    category: string;
    colour?: string | null;
    brand?: string | null;
    model?: string | null;
    description: string;
    tags: string[];
  };
  locationId: LocationItem | string;
  eventDate: string;
  images: ReportImage[];
  privateVerification?: { description?: string | null };
  status: ReportStatus;
  statusHistory: Array<{ status: ReportStatus; changedAt: string; note?: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreCriterion {
  earned: number;
  weight: number;
  included: boolean;
  reason: string;
}

export interface ScoreBreakdown {
  category: ScoreCriterion;
  nameSimilarity: ScoreCriterion;
  location: ScoreCriterion;
  dateProximity: ScoreCriterion;
  colour: ScoreCriterion;
  brandModel: ScoreCriterion;
  rawEarned: number;
  maxPossible: number;
  normalizedScore: number;
}

export interface MatchItem {
  _id: string;
  tenantId: string;
  lostReportId: ReportItem;
  foundReportId: ReportItem;
  score: number;
  classification: 'STRONG' | 'POSSIBLE';
  scoreBreakdown: ScoreBreakdown;
  status: MatchStatus;
  createdAt: string;
}

export interface ClaimItem {
  _id: string;
  tenantId: string;
  matchId?: MatchItem | string | null;
  lostReportId?: ReportItem | null;
  foundReportId: ReportItem;
  claimantId: { _id: string; name: string; email?: string; department?: string; campusIdNumber?: string };
  proofDescription: string;
  status: ClaimStatus;
  reviewNotes?: string | null;
  reviewedBy?: { _id: string; name: string } | null;
  reviewedAt?: string | null;
  handoverNotes?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  referenceId?: string | null;
  referenceType?: 'REPORT' | 'MATCH' | 'CLAIM' | 'USER' | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  _id: string;
  tenantId?: { _id: string; name: string; slug: string } | string | null;
  actorScope: 'PLATFORM' | 'COLLEGE';
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}
