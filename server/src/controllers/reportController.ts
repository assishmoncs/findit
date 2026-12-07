import fs from 'fs';
import { NextFunction, Request, Response } from 'express';
import { Location, Match, Report } from '../models';
import { getTenantObjectId, tenantScope } from '../middleware/tenant';
import { recordAuditLog } from '../services/audit/auditService';
import { generateMatchesForReport } from '../services/matching/matchingService';
import { createNotification } from '../services/notifications/notificationService';
import {
  deleteStoredImage,
  resolveSafeUploadPath,
  saveReportImages
} from '../services/uploads/uploadService';
import { sendSuccess } from '../utils/apiResponse';
import { AppError, ForbiddenError, NotFoundError } from '../utils/errors';

function stripPrivateVerification<T extends Record<string, any>>(
  report: T,
  canViewPrivate: boolean
): T {
  const obj = typeof report.toObject === 'function' ? report.toObject() : { ...report };
  if (!canViewPrivate) {
    delete obj.privateVerification;
  }
  return obj;
}

export async function createReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const tenantId = getTenantObjectId(req);
    const { type, item, locationId, eventDate, privateVerification, onBehalfOfSecurity } =
      req.body;

    // Ensure location belongs to the user's college
    const location = await Location.findOne(tenantScope(req, { _id: locationId, isActive: true }));
    if (!location) {
      throw new NotFoundError('Selected campus location was not found in your college');
    }

    const report = await Report.create({
      tenantId,
      reporterId: req.auth!.userId,
      submittedByAdminId:
        req.auth!.role === 'COLLEGE_ADMIN' && onBehalfOfSecurity ? req.auth!.userId : null,
      type,
      item: {
        ...item,
        colour: item.colour ? String(item.colour).toUpperCase().trim() : null,
        tags: (item.tags || []).map((t: string) => t.toLowerCase().trim()).filter(Boolean)
      },
      locationId: location._id,
      eventDate: new Date(eventDate),
      privateVerification: privateVerification?.description
        ? { description: privateVerification.description }
        : undefined,
      status: 'OPEN',
      statusHistory: [
        {
          status: 'OPEN',
          changedAt: new Date(),
          changedBy: req.auth!.userId,
          note:
            req.auth!.role === 'COLLEGE_ADMIN' && onBehalfOfSecurity
              ? 'Logged by College Admin on behalf of campus security desk'
              : 'Report created'
        }
      ]
    });

    // Save uploaded images if included in multipart request
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length > 0) {
      const savedImages = await saveReportImages(
        String(tenantId),
        String(report._id),
        files
      );
      report.images = savedImages;
      await report.save();
    }

    // Trigger tenant-isolated Smart Matching Engine
    const matchesGenerated = await generateMatchesForReport(report._id as any);

    const populated = await Report.findById(report._id)
      .populate('locationId', 'campusName building area')
      .populate('reporterId', 'name department')
      .lean();

    return sendSuccess(
      res,
      { report: populated, matchesGenerated },
      `${type === 'LOST' ? 'Lost' : 'Found'} item report submitted`,
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function listReports(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = tenantScope(req, { isDeleted: false });

    if (req.query.type === 'LOST' || req.query.type === 'FOUND') {
      filter.type = req.query.type;
    }
    if (typeof req.query.status === 'string' && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }
    if (typeof req.query.category === 'string' && req.query.category !== 'ALL') {
      filter['item.category'] = req.query.category;
    }
    if (typeof req.query.colour === 'string' && req.query.colour.trim() !== '') {
      filter['item.colour'] = req.query.colour.toUpperCase().trim();
    }
    if (typeof req.query.locationId === 'string' && req.query.locationId.trim() !== '') {
      filter.locationId = req.query.locationId;
    }
    if (req.query.mine === 'true') {
      filter.reporterId = req.auth!.userId;
    }

    if (req.query.dateFrom || req.query.dateTo) {
      const dateCond: Record<string, Date> = {};
      if (typeof req.query.dateFrom === 'string' && !Number.isNaN(Date.parse(req.query.dateFrom))) {
        dateCond.$gte = new Date(req.query.dateFrom);
      }
      if (typeof req.query.dateTo === 'string' && !Number.isNaN(Date.parse(req.query.dateTo))) {
        dateCond.$lte = new Date(req.query.dateTo);
      }
      if (Object.keys(dateCond).length > 0) {
        filter.eventDate = dateCond;
      }
    }

    if (typeof req.query.q === 'string' && req.query.q.trim().length > 0) {
      const escaped = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { 'item.name': regex },
        { 'item.description': regex },
        { 'item.brand': regex },
        { 'item.tags': regex }
      ];
    }

    const sortParam = String(req.query.sort || 'newest');
    const sortSpec: Record<string, 1 | -1> =
      sortParam === 'oldest'
        ? { createdAt: 1 }
        : sortParam === 'event_desc'
          ? { eventDate: -1 }
          : sortParam === 'event_asc'
            ? { eventDate: 1 }
            : { createdAt: -1 };

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .select('-privateVerification')
        .populate('locationId', 'campusName building area')
        .populate('reporterId', 'name department')
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter)
    ]);

    return sendSuccess(res, { reports }, 'Reports retrieved', 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReportById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    )
      .populate('locationId', 'campusName building area')
      .populate('reporterId', 'name department email')
      .lean();

    if (!report) {
      throw new NotFoundError('Report not found in your college');
    }

    const reporterObj = report.reporterId as any;
    const isOwner = String(reporterObj?._id || reporterObj) === req.auth!.userId;
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';

    // Private verification details are NEVER exposed to other students
    const sanitized = stripPrivateVerification(report, isOwner || isAdmin);
    if (!isOwner && !isAdmin && sanitized.reporterId && typeof sanitized.reporterId === 'object') {
      delete sanitized.reporterId.email;
    }

    return sendSuccess(res, { report: sanitized });
  } catch (err) {
    return next(err);
  }
}

export async function updateReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    );
    if (!report) throw new NotFoundError('Report not found');

    const isOwner = String(report.reporterId) === req.auth!.userId;
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';
    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('You can only edit your own reports');
    }
    if (!['OPEN', 'FLAGGED'].includes(report.status) && !isAdmin) {
      throw new AppError(`Cannot edit report while status is ${report.status}`, 400);
    }

    const { item, locationId, eventDate, privateVerification } = req.body;
    if (locationId) {
      const loc = await Location.findOne(tenantScope(req, { _id: locationId, isActive: true }));
      if (!loc) throw new NotFoundError('Selected location not found in your college');
      report.locationId = loc._id as any;
    }
    if (eventDate) {
      report.eventDate = new Date(eventDate);
    }
    if (item) {
      report.item = {
        ...report.item,
        ...item,
        colour:
          item.colour !== undefined
            ? item.colour
              ? String(item.colour).toUpperCase().trim()
              : null
            : report.item.colour
      };
    }
    if (privateVerification !== undefined) {
      report.privateVerification = { description: privateVerification.description || null };
    }

    await report.save();

    // Recalculate matches whenever core attributes change
    const matchesUpdated = await generateMatchesForReport(report._id as any);

    return sendSuccess(res, { report, matchesUpdated }, 'Report updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    );
    if (!report) throw new NotFoundError('Report not found');

    const isOwner = String(report.reporterId) === req.auth!.userId;
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';
    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('You do not have permission to delete this report');
    }
    if (report.status === 'RESERVED' || report.status === 'RETURNED') {
      throw new AppError('Cannot delete a reserved or returned report', 400);
    }

    // Soft deletion
    report.isDeleted = true;
    report.deletedAt = new Date();
    report.status = 'CLOSED';
    report.statusHistory.push({
      status: 'CLOSED',
      changedAt: new Date(),
      changedBy: req.auth!.userId as any,
      note: 'Report soft-deleted'
    });
    await report.save();

    // Clean up orphaned image files from persistent volume
    await Promise.all(report.images.map((img) => deleteStoredImage(img.storagePath)));

    return sendSuccess(res, { deleted: true }, 'Report deleted');
  } catch (err) {
    return next(err);
  }
}

export async function moderateReportStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { status, note } = req.body;
    const allowed = ['OPEN', 'CLOSED', 'FLAGGED', 'EXPIRED'];
    if (!allowed.includes(status)) {
      throw new AppError(`Status must be one of ${allowed.join(', ')}`, 400);
    }

    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    );
    if (!report) throw new NotFoundError('Report not found');

    report.status = status;
    report.statusHistory.push({
      status,
      changedAt: new Date(),
      changedBy: req.auth!.userId as any,
      note: note || `Status updated to ${status} by College Admin`
    });
    await report.save();

    await createNotification({
      tenantId: getTenantObjectId(req),
      userId: report.reporterId,
      type: 'REPORT_STATUS_CHANGED',
      title: `Report "${report.item.name}" marked ${status}`,
      message: note || `A college administrator updated your report status to ${status}.`,
      referenceId: report._id as any,
      referenceType: 'REPORT'
    });

    await recordAuditLog({
      tenantId: getTenantObjectId(req),
      actorId: req.auth!.userId,
      actorScope: 'COLLEGE',
      actorRole: 'COLLEGE_ADMIN',
      action: 'REPORT_MODERATED',
      targetType: 'REPORT',
      targetId: String(report._id),
      metadata: { status },
      ipAddress: req.ip
    });

    return sendSuccess(res, { report }, `Report status changed to ${status}`);
  } catch (err) {
    return next(err);
  }
}

export async function uploadReportImages(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    );
    if (!report) throw new NotFoundError('Report not found');

    const isOwner = String(report.reporterId) === req.auth!.userId;
    const isAdmin = req.auth!.role === 'COLLEGE_ADMIN';
    if (!isOwner && !isAdmin) {
      throw new ForbiddenError('Not authorized to upload images to this report');
    }

    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      throw new AppError('No image files uploaded', 400);
    }

    const saved = await saveReportImages(
      String(report.tenantId),
      String(report._id),
      files
    );
    report.images.push(...saved);
    await report.save();

    return sendSuccess(res, { images: report.images }, 'Images uploaded successfully', 201);
  } catch (err) {
    return next(err);
  }
}

/**
 * Controlled, authenticated, tenant-isolated image streaming endpoint.
 * Prevents users of College A from accessing College B's uploaded photos.
 */
export async function serveReportImage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { tenantId, reportId, filename } = req.params;

    if (req.auth!.scope === 'COLLEGE' && req.auth!.tenantId !== tenantId) {
      throw new ForbiddenError('Access to another college’s images is forbidden');
    }

    const absPath = resolveSafeUploadPath(tenantId, reportId, filename);
    if (!fs.existsSync(absPath)) {
      throw new NotFoundError('Image not found');
    }

    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(absPath);
  } catch (err) {
    next(err);
  }
}

export async function getReportMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const report = await Report.findOne(
      tenantScope(req, { _id: req.params.id, isDeleted: false })
    ).lean();
    if (!report) throw new NotFoundError('Report not found');

    const matchQuery =
      report.type === 'LOST'
        ? tenantScope(req, { lostReportId: report._id, status: { $ne: 'DISMISSED' } })
        : tenantScope(req, { foundReportId: report._id, status: { $ne: 'DISMISSED' } });

    const matches = await Match.find(matchQuery)
      .populate({
        path: 'lostReportId',
        select: '-privateVerification',
        populate: { path: 'locationId', select: 'campusName building area' }
      })
      .populate({
        path: 'foundReportId',
        select: '-privateVerification',
        populate: { path: 'locationId', select: 'campusName building area' }
      })
      .sort({ score: -1 })
      .limit(5)
      .lean();

    return sendSuccess(res, { matches });
  } catch (err) {
    return next(err);
  }
}
