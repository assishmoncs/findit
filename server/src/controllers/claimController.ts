import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { Claim } from '../models';
import { getTenantObjectId, tenantScope } from '../middleware/tenant';
import {
  cancelClaim,
  completeClaimHandover,
  reviewClaim,
  submitClaim
} from '../services/claims/claimService';
import { sendSuccess } from '../utils/apiResponse';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function createClaim(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const claim = await submitClaim({
      tenantId: getTenantObjectId(req),
      claimantId: new Types.ObjectId(req.auth!.userId),
      foundReportId: req.body.foundReportId,
      lostReportId: req.body.lostReportId,
      matchId: req.body.matchId,
      proofDescription: req.body.proofDescription,
      ipAddress: req.ip
    });
    return sendSuccess(res, { claim }, 'Ownership claim submitted for verification', 201);
  } catch (err) {
    return next(err);
  }
}

export async function listMyClaims(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const claims = await Claim.find(
      tenantScope(req, { claimantId: req.auth!.userId })
    )
      .populate({
        path: 'foundReportId',
        select: '-privateVerification',
        populate: { path: 'locationId', select: 'campusName building area' }
      })
      .populate({
        path: 'lostReportId',
        select: '-privateVerification'
      })
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { claims });
  } catch (err) {
    return next(err);
  }
}

export async function listCollegeClaims(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const statusFilter =
      typeof req.query.status === 'string' && req.query.status !== 'ALL'
        ? { status: req.query.status }
        : {};

    const claims = await Claim.find(tenantScope(req, statusFilter))
      .populate('claimantId', 'name email department campusIdNumber')
      .populate({
        path: 'foundReportId',
        // College Admins ARE authorized reviewers and need privateVerification to verify ownership proof
        populate: { path: 'locationId', select: 'campusName building area' }
      })
      .populate({
        path: 'lostReportId'
      })
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    return sendSuccess(res, { claims });
  } catch (err) {
    return next(err);
  }
}

export async function getClaimById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';

    const query = Claim.findOne(tenantScope(req, { _id: req.params.id }))
      .populate('claimantId', 'name email department campusIdNumber')
      .populate({
        path: 'foundReportId',
        select: isAdmin ? undefined : '-privateVerification',
        populate: { path: 'locationId', select: 'campusName building area' }
      })
      .populate({
        path: 'lostReportId',
        select: isAdmin ? undefined : '-privateVerification'
      })
      .populate('matchId')
      .populate('reviewedBy', 'name');

    const claim = await query.lean();
    if (!claim) throw new NotFoundError('Claim not found in your college');

    const claimantObj = claim.claimantId as any;
    const isClaimant = String(claimantObj?._id || claimantObj) === req.auth!.userId;

    // Private claim information is strictly limited to the claimant or authorized college reviewers
    if (!isAdmin && !isClaimant) {
      throw new ForbiddenError('You do not have permission to view this claim');
    }

    return sendSuccess(res, { claim });
  } catch (err) {
    return next(err);
  }
}

export async function handleReviewClaim(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const claim = await reviewClaim({
      tenantId: getTenantObjectId(req),
      adminId: new Types.ObjectId(req.auth!.userId),
      claimId: req.params.id,
      decision: req.body.decision,
      reviewNotes: req.body.reviewNotes,
      ipAddress: req.ip
    });
    return sendSuccess(res, { claim }, `Claim updated to ${claim.status}`);
  } catch (err) {
    return next(err);
  }
}

export async function handleCompleteClaim(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const claim = await completeClaimHandover({
      tenantId: getTenantObjectId(req),
      adminId: new Types.ObjectId(req.auth!.userId),
      claimId: req.params.id,
      handoverNotes: req.body.handoverNotes,
      ipAddress: req.ip
    });
    return sendSuccess(res, { claim }, 'Item handover confirmed and reports resolved');
  } catch (err) {
    return next(err);
  }
}

export async function handleCancelClaim(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const claim = await cancelClaim(
      getTenantObjectId(req),
      new Types.ObjectId(req.auth!.userId),
      req.params.id
    );
    return sendSuccess(res, { claim }, 'Claim cancelled');
  } catch (err) {
    return next(err);
  }
}
