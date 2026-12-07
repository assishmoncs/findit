import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { AuditLog, Claim, College, Location, Report, User } from '../models';
import { recordAuditLog } from '../services/audit/auditService';
import { sendSuccess } from '../utils/apiResponse';
import { ConflictError, NotFoundError } from '../utils/errors';

export async function listPublicColleges(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const colleges = await College.find({ status: 'ACTIVE' })
      .select('name slug collegeCode logoUrl campusInfo registrationPolicy status')
      .sort({ name: 1 })
      .lean();
    return sendSuccess(res, { colleges });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCollegeBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const college = await College.findOne({
      slug: String(req.params.slug).toLowerCase(),
      status: 'ACTIVE'
    })
      .select('name slug collegeCode logoUrl campusInfo registrationPolicy status')
      .lean();

    if (!college) throw new NotFoundError('College not found');
    return sendSuccess(res, { college });
  } catch (err) {
    return next(err);
  }
}

export async function createCollege(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { adminUser, ...collegePayload } = req.body;
    const college = await College.create(collegePayload);

    // Create default Main Campus location so the tenant is immediately usable
    await Location.create({
      tenantId: college._id,
      campusName: `${college.name} Main Campus`,
      building: 'Main Academic Block',
      area: 'Central Reception'
    });

    let createdAdmin = null;
    if (adminUser) {
      const passwordHash = await bcrypt.hash(adminUser.password, 10);
      createdAdmin = await User.create({
        tenantId: college._id,
        name: adminUser.name,
        email: adminUser.email.toLowerCase(),
        passwordHash,
        role: 'COLLEGE_ADMIN',
        department: 'Campus Administration',
        status: 'ACTIVE'
      });
    }

    await recordAuditLog({
      tenantId: college._id as any,
      actorId: req.auth!.userId,
      actorScope: 'PLATFORM',
      actorRole: 'PLATFORM_ADMIN',
      action: 'COLLEGE_CREATED',
      targetType: 'COLLEGE',
      targetId: String(college._id),
      metadata: { name: college.name, slug: college.slug, collegeCode: college.collegeCode },
      ipAddress: req.ip
    });

    return sendSuccess(
      res,
      {
        college,
        adminUser: createdAdmin
          ? { _id: createdAdmin._id, name: createdAdmin.name, email: createdAdmin.email }
          : null
      },
      'College created successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function listColleges(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const colleges = await College.find().sort({ createdAt: -1 }).lean();

    const [userCounts, reportCounts] = await Promise.all([
      User.aggregate([{ $group: { _id: '$tenantId', count: { $sum: 1 } } }]),
      Report.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: '$tenantId',
            total: { $sum: 1 },
            returned: { $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] } }
          }
        }
      ])
    ]);

    const userMap = new Map(userCounts.map((u) => [String(u._id), u.count]));
    const reportMap = new Map(reportCounts.map((r) => [String(r._id), r]));

    const enriched = colleges.map((c) => {
      const rep = reportMap.get(String(c._id));
      return {
        ...c,
        stats: {
          users: userMap.get(String(c._id)) || 0,
          reports: rep?.total || 0,
          returned: rep?.returned || 0
        }
      };
    });

    return sendSuccess(res, { colleges: enriched });
  } catch (err) {
    return next(err);
  }
}

export async function getCollegeDetails(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const college = await College.findById(req.params.id).lean();
    if (!college) throw new NotFoundError('College not found');

    const [admins, userCount, reportCount, claimCount] = await Promise.all([
      User.find({ tenantId: college._id, role: 'COLLEGE_ADMIN' })
        .select('name email status createdAt')
        .lean(),
      User.countDocuments({ tenantId: college._id }),
      Report.countDocuments({ tenantId: college._id, isDeleted: false }),
      Claim.countDocuments({ tenantId: college._id })
    ]);

    return sendSuccess(res, {
      college,
      admins,
      stats: { userCount, reportCount, claimCount }
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateCollegeStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { status } = req.body;
    if (!['ACTIVE', 'SUSPENDED', 'PENDING'].includes(status)) {
      throw new ConflictError('Invalid college status');
    }

    const college = await College.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );
    if (!college) throw new NotFoundError('College not found');

    await recordAuditLog({
      tenantId: college._id as any,
      actorId: req.auth!.userId,
      actorScope: 'PLATFORM',
      actorRole: 'PLATFORM_ADMIN',
      action: status === 'ACTIVE' ? 'COLLEGE_ACTIVATED' : 'COLLEGE_SUSPENDED',
      targetType: 'COLLEGE',
      targetId: String(college._id),
      metadata: { status },
      ipAddress: req.ip
    });

    return sendSuccess(res, { college }, `College status updated to ${status}`);
  } catch (err) {
    return next(err);
  }
}

export async function assignCollegeAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const college = await College.findById(req.params.id);
    if (!college) throw new NotFoundError('College not found');

    const { name, email, password } = req.body;
    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ tenantId: college._id, email: normalizedEmail });

    if (existing) {
      existing.role = 'COLLEGE_ADMIN';
      existing.status = 'ACTIVE';
      await existing.save();
      return sendSuccess(res, { admin: existing }, 'Existing user promoted to College Admin');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await User.create({
      tenantId: college._id,
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'COLLEGE_ADMIN',
      department: 'Campus Administration',
      status: 'ACTIVE'
    });

    await recordAuditLog({
      tenantId: college._id as any,
      actorId: req.auth!.userId,
      actorScope: 'PLATFORM',
      actorRole: 'PLATFORM_ADMIN',
      action: 'COLLEGE_ADMIN_ASSIGNED',
      targetType: 'USER',
      targetId: String(admin._id),
      metadata: { email: normalizedEmail },
      ipAddress: req.ip
    });

    return sendSuccess(
      res,
      { admin: { _id: admin._id, name: admin.name, email: admin.email, role: admin.role } },
      'College administrator created',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function listPlatformCollegeAdmins(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const admins = await User.find({ role: 'COLLEGE_ADMIN' })
      .populate('tenantId', 'name slug collegeCode status')
      .select('name email role status tenantId createdAt')
      .sort({ createdAt: -1 })
      .lean();
    return sendSuccess(res, { admins });
  } catch (err) {
    return next(err);
  }
}

export async function listPlatformAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const limit = Math.min(100, Number(req.query.limit || 50));
    const logs = await AuditLog.find()
      .populate('tenantId', 'name slug')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return sendSuccess(res, { logs });
  } catch (err) {
    return next(err);
  }
}
