import { NextFunction, Request, Response } from 'express';
import { AuditLog, College, Location, User } from '../models';
import { getTenantObjectId, tenantScope } from '../middleware/tenant';
import { recordAuditLog } from '../services/audit/auditService';
import { createNotification } from '../services/notifications/notificationService';
import { sendSuccess } from '../utils/apiResponse';
import { AppError, NotFoundError } from '../utils/errors';

export async function getCollegeProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const college = await College.findById(getTenantObjectId(req)).lean();
    if (!college) throw new NotFoundError('College not found');
    return sendSuccess(res, { college });
  } catch (err) {
    return next(err);
  }
}

export async function updateCollegeProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const tenantId = getTenantObjectId(req);
    const college = await College.findByIdAndUpdate(
      tenantId,
      { $set: req.body },
      { new: true }
    );
    if (!college) throw new NotFoundError('College not found');

    await recordAuditLog({
      tenantId,
      actorId: req.auth!.userId,
      actorScope: 'COLLEGE',
      actorRole: 'COLLEGE_ADMIN',
      action: 'COLLEGE_SETTINGS_UPDATED',
      targetType: 'COLLEGE',
      targetId: String(tenantId),
      ipAddress: req.ip
    });

    return sendSuccess(res, { college }, 'College profile updated');
  } catch (err) {
    return next(err);
  }
}

export async function listLocations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.auth?.role === 'COLLEGE_ADMIN';
    const filter = tenantScope(req, includeInactive ? {} : { isActive: true });
    const locations = await Location.find(filter)
      .sort({ campusName: 1, building: 1, area: 1 })
      .lean();
    return sendSuccess(res, { locations });
  } catch (err) {
    return next(err);
  }
}

export async function createLocation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const tenantId = getTenantObjectId(req);
    const { campusName, building, area, parentLocationId } = req.body;

    if (parentLocationId) {
      const parent = await Location.findOne(tenantScope(req, { _id: parentLocationId }));
      if (!parent) throw new NotFoundError('Parent location not found in your college');
    }

    const location = await Location.create({
      tenantId,
      campusName,
      building,
      area: area || null,
      parentLocationId: parentLocationId || null,
      isActive: true
    });

    return sendSuccess(res, { location }, 'Campus location added', 201);
  } catch (err) {
    return next(err);
  }
}

export async function toggleLocationStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const location = await Location.findOne(tenantScope(req, { _id: req.params.id }));
    if (!location) throw new NotFoundError('Location not found');
    location.isActive = !location.isActive;
    await location.save();
    return sendSuccess(res, { location }, 'Location status updated');
  } catch (err) {
    return next(err);
  }
}

export async function listCollegeUsers(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const statusFilter =
      typeof req.query.status === 'string' && req.query.status !== 'ALL'
        ? { status: req.query.status }
        : {};
    const users = await User.find(tenantScope(req, statusFilter))
      .select('name email role department campusIdNumber phone status createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { users });
  } catch (err) {
    return next(err);
  }
}

export async function updateCollegeUserStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { status, role } = req.body;
    const tenantId = getTenantObjectId(req);

    // Strictly scoped to this college tenant - cannot touch users in another college
    const user = await User.findOne(tenantScope(req, { _id: req.params.id }));
    if (!user) throw new NotFoundError('User not found in your college');

    if (String(user._id) === req.auth!.userId && status === 'SUSPENDED') {
      throw new AppError('You cannot suspend your own administrator account', 400);
    }

    const previousStatus = user.status;
    if (status && ['ACTIVE', 'PENDING_APPROVAL', 'SUSPENDED'].includes(status)) {
      user.status = status;
    }
    if (role && ['CAMPUS_USER', 'COLLEGE_ADMIN'].includes(role)) {
      user.role = role;
    }
    await user.save();

    if (previousStatus === 'PENDING_APPROVAL' && user.status === 'ACTIVE') {
      await createNotification({
        tenantId,
        userId: user._id as any,
        type: 'ACCOUNT_APPROVED',
        title: 'Your campus account has been approved',
        message: 'Welcome to FindIt! You can now submit reports, view matches, and file claims.',
        referenceId: user._id as any,
        referenceType: 'USER'
      });
    }

    await recordAuditLog({
      tenantId,
      actorId: req.auth!.userId,
      actorScope: 'COLLEGE',
      actorRole: 'COLLEGE_ADMIN',
      action: 'USER_ACCOUNT_UPDATED',
      targetType: 'USER',
      targetId: String(user._id),
      metadata: { status: user.status, role: user.role },
      ipAddress: req.ip
    });

    return sendSuccess(res, { user }, 'User account updated');
  } catch (err) {
    return next(err);
  }
}

export async function listCollegeAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const logs = await AuditLog.find(tenantScope(req))
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return sendSuccess(res, { logs });
  } catch (err) {
    return next(err);
  }
}
