import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { College, PlatformAdmin, User } from '../models';
import { AuthScope, UserRole } from '../types/auth';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface JwtPayload {
  sub: string;
  scope: AuthScope;
  role: UserRole;
  tenantId?: string;
}

export const AUTH_COOKIE_NAME = 'findit_token';

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn']
  });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/'
  });
}

function extractToken(req: Request): string | null {
  if (req.cookies && typeof req.cookies[AUTH_COOKIE_NAME] === 'string') {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new UnauthorizedError('Authentication token is missing'));
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    } catch {
      return next(new UnauthorizedError('Invalid or expired authentication token'));
    }

    if (decoded.scope === 'PLATFORM') {
      const admin = await PlatformAdmin.findById(decoded.sub).lean();
      if (!admin || admin.status !== 'ACTIVE') {
        return next(new UnauthorizedError('Platform administrator account is inactive'));
      }
      req.auth = {
        userId: String(admin._id),
        scope: 'PLATFORM',
        role: 'PLATFORM_ADMIN',
        email: admin.email,
        name: admin.name
      };
      return next();
    }

    if (decoded.scope === 'COLLEGE' && decoded.tenantId) {
      const [user, college] = await Promise.all([
        User.findOne({ _id: decoded.sub, tenantId: decoded.tenantId }).lean(),
        College.findById(decoded.tenantId).lean()
      ]);

      if (!user || user.status !== 'ACTIVE') {
        return next(new UnauthorizedError('User account is not active'));
      }
      if (!college || college.status !== 'ACTIVE') {
        return next(new ForbiddenError('Your college environment is currently suspended or inactive'));
      }

      req.auth = {
        userId: String(user._id),
        scope: 'COLLEGE',
        role: user.role,
        tenantId: String(user.tenantId),
        email: user.email,
        name: user.name
      };
      return next();
    }

    return next(new UnauthorizedError('Invalid authentication scope'));
  } catch (err) {
    return next(err);
  }
}

export function requirePlatformAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth || req.auth.scope !== 'PLATFORM' || req.auth.role !== 'PLATFORM_ADMIN') {
    return next(new ForbiddenError('Platform administrator privileges required'));
  }
  return next();
}

export function requireCollegeRoles(...allowedRoles: Array<'CAMPUS_USER' | 'COLLEGE_ADMIN'>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth || req.auth.scope !== 'COLLEGE' || !req.auth.tenantId) {
      return next(new ForbiddenError('College workspace authentication required'));
    }
    if (!allowedRoles.includes(req.auth.role as 'CAMPUS_USER' | 'COLLEGE_ADMIN')) {
      return next(new ForbiddenError('Insufficient college permissions for this action'));
    }
    return next();
  };
}
