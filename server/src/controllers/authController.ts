import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { NextFunction, Request, Response } from 'express';
import { College, PlatformAdmin, User } from '../models';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken
} from '../middleware/auth';
import { issueCsrfToken } from '../middleware/csrf';
import { recordAuditLog } from '../services/audit/auditService';
import { sendSuccess } from '../utils/apiResponse';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError
} from '../utils/errors';

export async function getCsrfToken(_req: Request, res: Response): Promise<Response> {
  const csrfToken = issueCsrfToken(res);
  return sendSuccess(res, { csrfToken }, 'CSRF token issued');
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { collegeCode, name, email, password, department, campusIdNumber, phone } =
      req.body;

    const college = await College.findOne({
      collegeCode: String(collegeCode).toUpperCase(),
      status: 'ACTIVE'
    });
    if (!college) {
      throw new NotFoundError('No active college found with that college code');
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const domain = normalizedEmail.split('@')[1] || '';

    // Enforce optional college email domain restriction
    if (
      college.registrationPolicy === 'DOMAIN_RESTRICTED' &&
      college.emailDomains.length > 0 &&
      !college.emailDomains.includes(domain)
    ) {
      throw new ForbiddenError(
        `Registration for ${college.name} requires an approved email domain (${college.emailDomains.join(', ')})`
      );
    }

    const existing = await User.findOne({
      tenantId: college._id,
      email: normalizedEmail
    });
    if (existing) {
      throw new ConflictError('An account with this email already exists in your college');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const initialStatus =
      college.registrationPolicy === 'ADMIN_APPROVAL' ? 'PENDING_APPROVAL' : 'ACTIVE';

    const user = await User.create({
      tenantId: college._id,
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'CAMPUS_USER',
      department,
      campusIdNumber,
      phone,
      status: initialStatus
    });

    await recordAuditLog({
      tenantId: college._id as any,
      actorId: user._id as any,
      actorScope: 'COLLEGE',
      actorRole: 'CAMPUS_USER',
      action: 'USER_REGISTERED',
      targetType: 'USER',
      targetId: String(user._id),
      metadata: { status: initialStatus },
      ipAddress: req.ip
    });

    if (initialStatus === 'PENDING_APPROVAL') {
      return sendSuccess(
        res,
        {
          requiresApproval: true,
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status
          },
          college: {
            _id: college._id,
            name: college.name,
            slug: college.slug
          }
        },
        'Registration submitted. Your account is pending approval by your College Administrator.',
        201
      );
    }

    const token = signAuthToken({
      sub: String(user._id),
      scope: 'COLLEGE',
      role: user.role,
      tenantId: String(college._id)
    });
    setAuthCookie(res, token);
    const csrfToken = issueCsrfToken(res);

    return sendSuccess(
      res,
      {
        requiresApproval: false,
        token,
        csrfToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          department: user.department,
          campusIdNumber: user.campusIdNumber,
          tenantId: college._id
        },
        college: {
          _id: college._id,
          name: college.name,
          slug: college.slug,
          collegeCode: college.collegeCode
        }
      },
      'Account registered successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { collegeSlug, collegeCode, email, password } = req.body;

    const collegeFilter = collegeSlug
      ? { slug: String(collegeSlug).toLowerCase() }
      : { collegeCode: String(collegeCode).toUpperCase() };

    const college = await College.findOne(collegeFilter);
    if (!college) {
      throw new UnauthorizedError('Invalid college or credentials');
    }
    if (college.status !== 'ACTIVE') {
      throw new ForbiddenError('This college workspace is currently suspended or inactive');
    }

    const user = await User.findOne({
      tenantId: college._id,
      email: String(email).toLowerCase().trim()
    }).select('+passwordHash');

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (user.status === 'PENDING_APPROVAL') {
      throw new ForbiddenError('Your account is awaiting approval from your College Administrator');
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenError('Your account has been suspended. Contact your College Administrator.');
    }

    const token = signAuthToken({
      sub: String(user._id),
      scope: 'COLLEGE',
      role: user.role,
      tenantId: String(college._id)
    });
    setAuthCookie(res, token);
    const csrfToken = issueCsrfToken(res);

    return sendSuccess(
      res,
      {
        token,
        csrfToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          department: user.department,
          campusIdNumber: user.campusIdNumber,
          phone: user.phone,
          tenantId: college._id
        },
        college: {
          _id: college._id,
          name: college.name,
          slug: college.slug,
          collegeCode: college.collegeCode
        }
      },
      'Logged in successfully'
    );
  } catch (err) {
    return next(err);
  }
}

export async function platformLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { email, password } = req.body;
    const admin = await PlatformAdmin.findOne({
      email: String(email).toLowerCase().trim()
    }).select('+passwordHash');

    if (!admin || admin.status !== 'ACTIVE') {
      throw new UnauthorizedError('Invalid platform administrator credentials');
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid platform administrator credentials');
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAuthToken({
      sub: String(admin._id),
      scope: 'PLATFORM',
      role: 'PLATFORM_ADMIN'
    });
    setAuthCookie(res, token);
    const csrfToken = issueCsrfToken(res);

    return sendSuccess(
      res,
      {
        token,
        csrfToken,
        user: {
          _id: admin._id,
          name: admin.name,
          email: admin.email,
          role: 'PLATFORM_ADMIN',
          scope: 'PLATFORM'
        }
      },
      'Platform administrator authenticated'
    );
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req: Request, res: Response): Promise<Response> {
  clearAuthCookie(res);
  return sendSuccess(res, { loggedOut: true }, 'Logged out successfully');
}

export async function me(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    if (!req.auth) throw new UnauthorizedError();

    if (req.auth.scope === 'PLATFORM') {
      const admin = await PlatformAdmin.findById(req.auth.userId).lean();
      if (!admin) throw new UnauthorizedError();
      return sendSuccess(res, {
        user: {
          _id: admin._id,
          name: admin.name,
          email: admin.email,
          role: 'PLATFORM_ADMIN',
          scope: 'PLATFORM'
        },
        college: null
      });
    }

    const [user, college] = await Promise.all([
      User.findOne({ _id: req.auth.userId, tenantId: req.auth.tenantId }).lean(),
      College.findById(req.auth.tenantId).lean()
    ]);

    if (!user || !college) throw new UnauthorizedError();

    return sendSuccess(res, {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        department: user.department,
        campusIdNumber: user.campusIdNumber,
        phone: user.phone,
        tenantId: user.tenantId,
        scope: 'COLLEGE'
      },
      college: {
        _id: college._id,
        name: college.name,
        slug: college.slug,
        collegeCode: college.collegeCode,
        campusInfo: college.campusInfo
      }
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    if (!req.auth || req.auth.scope !== 'COLLEGE') {
      throw new ForbiddenError('College user profile required');
    }

    const updated = await User.findOneAndUpdate(
      { _id: req.auth.userId, tenantId: req.auth.tenantId },
      { $set: req.body },
      { new: true }
    ).lean();

    if (!updated) throw new NotFoundError('User not found');
    return sendSuccess(res, { user: updated }, 'Profile updated');
  } catch (err) {
    return next(err);
  }
}

/**
 * Local-friendly password reset flow without external email provider dependency.
 * Generates a cryptographically random token, stores only its SHA-256 hash in MongoDB,
 * and returns a generic message (exposing the token only in non-production demo mode).
 */
export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { collegeCode, email } = req.body;
    const college = await College.findOne({
      collegeCode: String(collegeCode).toUpperCase()
    });
    if (!college) {
      return sendSuccess(
        res,
        { requested: true },
        'If an account matches those details, a password reset token has been generated.'
      );
    }

    const user = await User.findOne({
      tenantId: college._id,
      email: String(email).toLowerCase().trim()
    });

    if (!user) {
      return sendSuccess(
        res,
        { requested: true },
        'If an account matches those details, a password reset token has been generated.'
      );
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    return sendSuccess(
      res,
      {
        requested: true,
        // Local demo helper (in production with SMTP configured, email the link instead)
        demoResetToken: process.env.DEMO_SEED === 'true' ? rawToken : undefined
      },
      'Password reset token generated (valid for 30 minutes).'
    );
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const { collegeCode, email, token, newPassword } = req.body;
    const college = await College.findOne({
      collegeCode: String(collegeCode).toUpperCase()
    });
    if (!college) throw new AppError('Invalid reset request', 400, 'INVALID_RESET');

    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const user = await User.findOne({
      tenantId: college._id,
      email: String(email).toLowerCase().trim(),
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: { $gt: new Date() }
    }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

    if (!user) {
      throw new AppError('Invalid or expired password reset token', 400, 'INVALID_RESET_TOKEN');
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpiresAt = null;
    await user.save();

    return sendSuccess(res, { reset: true }, 'Password has been reset successfully');
  } catch (err) {
    return next(err);
  }
}
