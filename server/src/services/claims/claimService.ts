import { Types } from 'mongoose';
import { Claim, IClaim, Match, Report, User } from '../../models';
import { ConflictError, ForbiddenError, NotFoundError, AppError } from '../../utils/errors';
import { createNotification } from '../notifications/notificationService';
import { recordAuditLog } from '../audit/auditService';

export interface SubmitClaimInput {
  tenantId: Types.ObjectId;
  claimantId: Types.ObjectId;
  foundReportId: string;
  lostReportId?: string | null;
  matchId?: string | null;
  proofDescription: string;
  ipAddress?: string;
}

export async function submitClaim(input: SubmitClaimInput): Promise<IClaim> {
  const foundReport = await Report.findOne({
    _id: input.foundReportId,
    tenantId: input.tenantId,
    type: 'FOUND',
    isDeleted: false
  });

  if (!foundReport) {
    throw new NotFoundError('Found item report not found in your college');
  }
  if (foundReport.status !== 'OPEN') {
    throw new ConflictError(`Cannot submit claim: this found item is currently ${foundReport.status}`);
  }
  if (String(foundReport.reporterId) === String(input.claimantId)) {
    throw new AppError('You cannot claim an item that you reported as found', 400, 'SELF_CLAIM_NOT_ALLOWED');
  }

  // Prevent duplicate active claim by same claimant on same found report
  const existingActive = await Claim.findOne({
    tenantId: input.tenantId,
    foundReportId: foundReport._id,
    claimantId: input.claimantId,
    status: { $in: ['PENDING', 'UNDER_REVIEW', 'APPROVED'] }
  });
  if (existingActive) {
    throw new ConflictError('You already have an active claim for this found item');
  }

  let validatedLostReportId: Types.ObjectId | null = null;
  if (input.lostReportId) {
    const lostReport = await Report.findOne({
      _id: input.lostReportId,
      tenantId: input.tenantId,
      type: 'LOST',
      isDeleted: false
    });
    if (!lostReport) {
      throw new NotFoundError('Referenced lost report not found in your college');
    }
    validatedLostReportId = lostReport._id as Types.ObjectId;
  }

  let validatedMatchId: Types.ObjectId | null = null;
  if (input.matchId) {
    const match = await Match.findOne({
      _id: input.matchId,
      tenantId: input.tenantId,
      foundReportId: foundReport._id
    });
    if (match) {
      validatedMatchId = match._id as Types.ObjectId;
      if (!validatedLostReportId) {
        validatedLostReportId = match.lostReportId;
      }
      if (match.status === 'SUGGESTED') {
        match.status = 'CLAIMED';
        await match.save();
      }
    }
  }

  const claim = await Claim.create({
    tenantId: input.tenantId,
    matchId: validatedMatchId,
    lostReportId: validatedLostReportId,
    foundReportId: foundReport._id,
    claimantId: input.claimantId,
    proofDescription: input.proofDescription,
    status: 'PENDING'
  });

  // Notify college admins about the new claim
  const admins = await User.find({
    tenantId: input.tenantId,
    role: 'COLLEGE_ADMIN',
    status: 'ACTIVE'
  }).select('_id');

  await Promise.all(
    admins.map((admin) =>
      createNotification({
        tenantId: input.tenantId,
        userId: admin._id as Types.ObjectId,
        type: 'CLAIM_SUBMITTED',
        title: `New ownership claim for "${foundReport.item.name}"`,
        message: 'A student submitted ownership verification proof. Review it in the Claims panel.',
        referenceId: claim._id as Types.ObjectId,
        referenceType: 'CLAIM'
      })
    )
  );

  await recordAuditLog({
    tenantId: input.tenantId,
    actorId: input.claimantId,
    actorScope: 'COLLEGE',
    actorRole: 'CAMPUS_USER',
    action: 'CLAIM_SUBMITTED',
    targetType: 'CLAIM',
    targetId: String(claim._id),
    metadata: { foundReportId: String(foundReport._id) },
    ipAddress: input.ipAddress
  });

  return claim;
}

export interface ReviewClaimInput {
  tenantId: Types.ObjectId;
  adminId: Types.ObjectId;
  claimId: string;
  decision: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewNotes?: string;
  ipAddress?: string;
}

/**
 * Atomic claim review state transition.
 * Approving a claim atomically reserves the found report ONLY if it is still OPEN,
 * preventing concurrent approvals from handing the same item to multiple claimants.
 * Rejecting a claim leaves the found report OPEN.
 */
export async function reviewClaim(input: ReviewClaimInput): Promise<IClaim> {
  const claim = await Claim.findOne({
    _id: input.claimId,
    tenantId: input.tenantId
  });

  if (!claim) {
    throw new NotFoundError('Claim not found in your college');
  }
  if (!['PENDING', 'UNDER_REVIEW'].includes(claim.status)) {
    throw new ConflictError(`Claim cannot be reviewed because its status is ${claim.status}`);
  }

  if (input.decision === 'UNDER_REVIEW') {
    const updated = await Claim.findOneAndUpdate(
      { _id: claim._id, tenantId: input.tenantId, status: { $in: ['PENDING', 'UNDER_REVIEW'] } },
      {
        $set: {
          status: 'UNDER_REVIEW',
          reviewNotes: input.reviewNotes || claim.reviewNotes,
          reviewedBy: input.adminId,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );
    if (!updated) throw new ConflictError('Claim status changed concurrently');

    await createNotification({
      tenantId: input.tenantId,
      userId: claim.claimantId,
      type: 'CLAIM_UNDER_REVIEW',
      title: 'Your claim is under review',
      message: 'A college administrator is currently verifying your ownership proof.',
      referenceId: claim._id as Types.ObjectId,
      referenceType: 'CLAIM'
    });
    return updated;
  }

  if (input.decision === 'REJECTED') {
    const updated = await Claim.findOneAndUpdate(
      { _id: claim._id, tenantId: input.tenantId, status: { $in: ['PENDING', 'UNDER_REVIEW'] } },
      {
        $set: {
          status: 'REJECTED',
          reviewNotes: input.reviewNotes || 'Ownership proof did not match private verification details.',
          reviewedBy: input.adminId,
          reviewedAt: new Date()
        }
      },
      { new: true }
    );
    if (!updated) throw new ConflictError('Claim status changed concurrently');

    // Note: Found report intentionally remains OPEN so the true owner can still claim it.
    await createNotification({
      tenantId: input.tenantId,
      userId: claim.claimantId,
      type: 'CLAIM_REJECTED',
      title: 'Ownership claim rejected',
      message: updated.reviewNotes || 'Your ownership claim could not be verified.',
      referenceId: claim._id as Types.ObjectId,
      referenceType: 'CLAIM'
    });

    await recordAuditLog({
      tenantId: input.tenantId,
      actorId: input.adminId,
      actorScope: 'COLLEGE',
      actorRole: 'COLLEGE_ADMIN',
      action: 'CLAIM_REJECTED',
      targetType: 'CLAIM',
      targetId: String(claim._id),
      metadata: { foundReportId: String(claim.foundReportId) },
      ipAddress: input.ipAddress
    });

    return updated;
  }

  // APPROVED: Atomically reserve the found report ONLY if it is currently OPEN
  const reservedReport = await Report.findOneAndUpdate(
    {
      _id: claim.foundReportId,
      tenantId: input.tenantId,
      status: 'OPEN',
      isDeleted: false
    },
    {
      $set: { status: 'RESERVED' },
      $push: {
        statusHistory: {
          status: 'RESERVED',
          changedAt: new Date(),
          changedBy: input.adminId,
          note: `Reserved for approved claim ${String(claim._id)}`
        }
      }
    },
    { new: true }
  );

  if (!reservedReport) {
    throw new ConflictError(
      'This found item has already been reserved or returned to another claimant'
    );
  }

  // Atomically mark this claim as APPROVED
  const approvedClaim = await Claim.findOneAndUpdate(
    {
      _id: claim._id,
      tenantId: input.tenantId,
      status: { $in: ['PENDING', 'UNDER_REVIEW'] }
    },
    {
      $set: {
        status: 'APPROVED',
        reviewNotes: input.reviewNotes || 'Ownership verified. Please visit the Lost & Found desk for handover.',
        reviewedBy: input.adminId,
        reviewedAt: new Date()
      }
    },
    { new: true }
  );

  if (!approvedClaim) {
    // Rollback reservation if claim changed state concurrently
    await Report.updateOne(
      { _id: reservedReport._id, tenantId: input.tenantId, status: 'RESERVED' },
      {
        $set: { status: 'OPEN' },
        $push: {
          statusHistory: {
            status: 'OPEN',
            changedAt: new Date(),
            changedBy: input.adminId,
            note: 'Reservation rolled back due to concurrent claim state change'
          }
        }
      }
    );
    throw new ConflictError('Claim could not be approved due to a concurrent update');
  }

  await createNotification({
    tenantId: input.tenantId,
    userId: claim.claimantId,
    type: 'CLAIM_APPROVED',
    title: `Claim approved for "${reservedReport.item.name}"`,
    message: 'Your ownership proof was verified and the item is reserved for pickup. Please bring your college ID to the Lost & Found desk.',
    referenceId: approvedClaim._id as Types.ObjectId,
    referenceType: 'CLAIM'
  });

  await recordAuditLog({
    tenantId: input.tenantId,
    actorId: input.adminId,
    actorScope: 'COLLEGE',
    actorRole: 'COLLEGE_ADMIN',
    action: 'CLAIM_APPROVED',
    targetType: 'CLAIM',
    targetId: String(approvedClaim._id),
    metadata: { foundReportId: String(reservedReport._id) },
    ipAddress: input.ipAddress
  });

  return approvedClaim;
}

export interface CompleteClaimInput {
  tenantId: Types.ObjectId;
  adminId: Types.ObjectId;
  claimId: string;
  handoverNotes?: string;
  ipAddress?: string;
}

/**
 * Atomic handover completion.
 * Guarantees a found item can never be handed over more than once.
 */
export async function completeClaimHandover(input: CompleteClaimInput): Promise<IClaim> {
  const completedClaim = await Claim.findOneAndUpdate(
    {
      _id: input.claimId,
      tenantId: input.tenantId,
      status: 'APPROVED'
    },
    {
      $set: {
        status: 'COMPLETED',
        handoverNotes: input.handoverNotes || 'Item physically handed over and verified.',
        completedAt: new Date()
      }
    },
    { new: true }
  );

  if (!completedClaim) {
    throw new ConflictError('Only an APPROVED claim can be marked as completed');
  }

  const returnedFound = await Report.findOneAndUpdate(
    {
      _id: completedClaim.foundReportId,
      tenantId: input.tenantId,
      status: 'RESERVED'
    },
    {
      $set: { status: 'RETURNED' },
      $push: {
        statusHistory: {
          status: 'RETURNED',
          changedAt: new Date(),
          changedBy: input.adminId,
          note: `Returned via claim ${String(completedClaim._id)}`
        }
      }
    },
    { new: true }
  );

  if (!returnedFound) {
    // Rollback claim if found report was not in RESERVED state
    await Claim.updateOne(
      { _id: completedClaim._id, tenantId: input.tenantId },
      { $set: { status: 'APPROVED', completedAt: null } }
    );
    throw new ConflictError('Found item is not reserved or has already been returned');
  }

  // Mark associated lost report as RETURNED if linked
  if (completedClaim.lostReportId) {
    await Report.updateOne(
      {
        _id: completedClaim.lostReportId,
        tenantId: input.tenantId,
        status: { $in: ['OPEN', 'RESERVED'] }
      },
      {
        $set: { status: 'RETURNED' },
        $push: {
          statusHistory: {
            status: 'RETURNED',
            changedAt: new Date(),
            changedBy: input.adminId,
            note: `Reunited via claim ${String(completedClaim._id)}`
          }
        }
      }
    );
  }

  // Resolve related matches and reject any remaining pending competing claims
  await Match.updateMany(
    {
      tenantId: input.tenantId,
      $or: [
        { foundReportId: completedClaim.foundReportId },
        ...(completedClaim.lostReportId ? [{ lostReportId: completedClaim.lostReportId }] : [])
      ]
    },
    { $set: { status: 'RESOLVED' } }
  );

  await Claim.updateMany(
    {
      tenantId: input.tenantId,
      foundReportId: completedClaim.foundReportId,
      _id: { $ne: completedClaim._id },
      status: { $in: ['PENDING', 'UNDER_REVIEW'] }
    },
    {
      $set: {
        status: 'REJECTED',
        reviewNotes: 'Item was verified and returned to another confirmed owner.',
        reviewedBy: input.adminId,
        reviewedAt: new Date()
      }
    }
  );

  await createNotification({
    tenantId: input.tenantId,
    userId: completedClaim.claimantId,
    type: 'ITEM_RETURNED',
    title: `Handover confirmed: "${returnedFound.item.name}"`,
    message: 'Your item recovery has been confirmed by the Lost & Found desk.',
    referenceId: completedClaim._id as Types.ObjectId,
    referenceType: 'CLAIM'
  });

  await recordAuditLog({
    tenantId: input.tenantId,
    actorId: input.adminId,
    actorScope: 'COLLEGE',
    actorRole: 'COLLEGE_ADMIN',
    action: 'ITEM_HANDOVER_COMPLETED',
    targetType: 'CLAIM',
    targetId: String(completedClaim._id),
    metadata: {
      foundReportId: String(completedClaim.foundReportId),
      lostReportId: completedClaim.lostReportId ? String(completedClaim.lostReportId) : null
    },
    ipAddress: input.ipAddress
  });

  return completedClaim;
}

export async function cancelClaim(
  tenantId: Types.ObjectId,
  userId: Types.ObjectId,
  claimId: string
): Promise<IClaim> {
  const claim = await Claim.findOne({ _id: claimId, tenantId });
  if (!claim) throw new NotFoundError('Claim not found');
  if (String(claim.claimantId) !== String(userId)) {
    throw new ForbiddenError('You can only cancel your own claims');
  }
  if (!['PENDING', 'UNDER_REVIEW'].includes(claim.status)) {
    throw new ConflictError(`Cannot cancel a claim in ${claim.status} status`);
  }
  claim.status = 'CANCELLED';
  await claim.save();
  return claim;
}
