import { Types } from 'mongoose';
import { AuditLog } from '../../models';

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'jwt',
  'proofDescription',
  'privateVerification',
  'resetPasswordToken'
]);

function sanitizeMetadata(meta?: Record<string, unknown>): Record<string, unknown> {
  if (!meta) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export interface AuditLogInput {
  tenantId?: Types.ObjectId | string | null;
  actorId: Types.ObjectId | string;
  actorScope: 'PLATFORM' | 'COLLEGE';
  actorRole: 'PLATFORM_ADMIN' | 'COLLEGE_ADMIN' | 'CAMPUS_USER';
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await AuditLog.create({
      tenantId: input.tenantId ? new Types.ObjectId(String(input.tenantId)) : null,
      actorId: new Types.ObjectId(String(input.actorId)),
      actorScope: input.actorScope,
      actorRole: input.actorRole,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId || null,
      metadata: sanitizeMetadata(input.metadata),
      ipAddress: input.ipAddress || null
    });
  } catch {
    // Audit log failures should not crash business workflows
  }
}
