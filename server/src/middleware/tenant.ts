import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

/**
 * Enforces that the request has a verified backend-established college tenantId.
 * Rejects any attempt by a client to spoof or override tenantId via headers, query, or body.
 */
export function requireTenant(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (!req.auth || req.auth.scope !== 'COLLEGE' || !req.auth.tenantId) {
    return next(new UnauthorizedError('Verified college tenant context is required'));
  }

  const verifiedTenantId = req.auth.tenantId;

  // Reject explicit cross-tenant tampering attempts
  const headerTenant = req.headers['x-tenant-id'];
  if (typeof headerTenant === 'string' && headerTenant !== verifiedTenantId) {
    return next(new ForbiddenError('Cross-tenant access attempt blocked'));
  }
  if (req.body && typeof req.body === 'object' && 'tenantId' in req.body) {
    if (String(req.body.tenantId) !== verifiedTenantId) {
      return next(new ForbiddenError('Tenant ID cannot be overridden by client input'));
    }
    delete req.body.tenantId;
  }
  if (req.query && typeof req.query.tenantId === 'string' && req.query.tenantId !== verifiedTenantId) {
    return next(new ForbiddenError('Cross-tenant query filter blocked'));
  }

  return next();
}

/**
 * Reusable tenant-scoping utility.
 * Always injects the verified tenantId ObjectId into any Mongoose filter.
 */
export function tenantScope<T extends Record<string, unknown>>(
  req: Request,
  filter: T = {} as T
): T & { tenantId: Types.ObjectId } {
  if (!req.auth?.tenantId) {
    throw new UnauthorizedError('Missing verified tenant context');
  }
  return {
    ...filter,
    tenantId: new Types.ObjectId(req.auth.tenantId)
  };
}

export function getTenantObjectId(req: Request): Types.ObjectId {
  if (!req.auth?.tenantId) {
    throw new UnauthorizedError('Missing verified tenant context');
  }
  return new Types.ObjectId(req.auth.tenantId);
}
