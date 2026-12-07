import { NextFunction, Request, Response } from 'express';
import { Match, Report } from '../models';
import { tenantScope } from '../middleware/tenant';
import { sendSuccess } from '../utils/apiResponse';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function listMyMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';
    let filter: Record<string, unknown> = tenantScope(req);

    if (!isAdmin || req.query.mine === 'true') {
      const myReports = await Report.find(
        tenantScope(req, { reporterId: req.auth!.userId, isDeleted: false })
      ).select('_id');
      const ids = myReports.map((r) => r._id);
      filter = tenantScope(req, {
        $or: [{ lostReportId: { $in: ids } }, { foundReportId: { $in: ids } }]
      });
    }

    if (typeof req.query.status === 'string' && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }

    const matches = await Match.find(filter)
      .populate({
        path: 'lostReportId',
        select: '-privateVerification',
        populate: [
          { path: 'locationId', select: 'campusName building area' },
          { path: 'reporterId', select: 'name department' }
        ]
      })
      .populate({
        path: 'foundReportId',
        select: '-privateVerification',
        populate: [
          { path: 'locationId', select: 'campusName building area' },
          { path: 'reporterId', select: 'name department' }
        ]
      })
      .sort({ score: -1, createdAt: -1 })
      .limit(50)
      .lean();

    return sendSuccess(res, { matches });
  } catch (err) {
    return next(err);
  }
}

export async function getMatchById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const match = await Match.findOne(tenantScope(req, { _id: req.params.id }))
      .populate({
        path: 'lostReportId',
        select: '-privateVerification',
        populate: [
          { path: 'locationId', select: 'campusName building area' },
          { path: 'reporterId', select: 'name department' }
        ]
      })
      .populate({
        path: 'foundReportId',
        select: '-privateVerification',
        populate: [
          { path: 'locationId', select: 'campusName building area' },
          { path: 'reporterId', select: 'name department' }
        ]
      })
      .lean();

    if (!match) throw new NotFoundError('Match not found in your college');
    return sendSuccess(res, { match });
  } catch (err) {
    return next(err);
  }
}

export async function dismissMatch(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const match = await Match.findOne(tenantScope(req, { _id: req.params.id }))
      .populate('lostReportId', 'reporterId')
      .populate('foundReportId', 'reporterId');

    if (!match) throw new NotFoundError('Match not found');

    const lostReporter = String((match.lostReportId as any)?.reporterId);
    const foundReporter = String((match.foundReportId as any)?.reporterId);
    const isParticipant =
      lostReporter === req.auth!.userId || foundReporter === req.auth!.userId;

    if (!isParticipant && req.auth!.role !== 'COLLEGE_ADMIN') {
      throw new ForbiddenError('Not authorized to dismiss this match');
    }

    match.status = 'DISMISSED';
    await match.save();

    return sendSuccess(res, { match }, 'Match dismissed');
  } catch (err) {
    return next(err);
  }
}
