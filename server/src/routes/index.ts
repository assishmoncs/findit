import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { isDatabaseConnected } from '../config/database';
import { openApiSpec } from '../config/swagger';
import * as analyticsCtrl from '../controllers/analyticsController';
import * as authCtrl from '../controllers/authController';
import * as claimCtrl from '../controllers/claimController';
import * as collegeCtrl from '../controllers/collegeController';
import * as matchCtrl from '../controllers/matchController';
import * as notifCtrl from '../controllers/notificationController';
import * as platformCtrl from '../controllers/platformController';
import * as reportCtrl from '../controllers/reportController';
import {
  requireAuth,
  requireCollegeRoles,
  requirePlatformAdmin
} from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimit';
import { requireTenant } from '../middleware/tenant';
import { validateBody } from '../middleware/validate';
import { uploadMiddleware } from '../services/uploads/uploadService';
import { sendSuccess } from '../utils/apiResponse';
import {
  collegeLoginSchema,
  completeClaimSchema,
  createClaimSchema,
  createCollegeSchema,
  createLocationSchema,
  createReportSchema,
  forgotPasswordSchema,
  platformLoginSchema,
  registerSchema,
  resetPasswordSchema,
  reviewClaimSchema,
  updateCollegeProfileSchema,
  updateProfileSchema,
  updateReportSchema
} from '../validators/schemas';

const router = Router();

// System health & OpenAPI documentation
router.get('/health', (_req, res) => {
  const dbConnected = isDatabaseConnected();
  const status = dbConnected ? 200 : 503;
  res.status(status).json({
    success: dbConnected,
    message: dbConnected ? 'FindIt API is healthy' : 'Database unavailable',
    data: {
      status: dbConnected ? 'ok' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
});

router.get('/docs/openapi.json', (_req, res) => res.json(openApiSpec));
router.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Public college directory (non-sensitive active college metadata)
router.get('/public/colleges', platformCtrl.listPublicColleges);
router.get('/public/colleges/:slug', platformCtrl.getPublicCollegeBySlug);

// Authentication routes
router.get('/auth/csrf-token', authCtrl.getCsrfToken);
router.post('/auth/register', authRateLimiter, validateBody(registerSchema), authCtrl.register);
router.post('/auth/login', authRateLimiter, validateBody(collegeLoginSchema), authCtrl.login);
router.post('/auth/platform-login', authRateLimiter, validateBody(platformLoginSchema), authCtrl.platformLogin);
router.post('/auth/logout', authCtrl.logout);
router.get('/auth/me', requireAuth, authCtrl.me);
router.patch('/auth/profile', requireAuth, requireTenant, validateBody(updateProfileSchema), authCtrl.updateProfile);
router.post('/auth/forgot-password', authRateLimiter, validateBody(forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/auth/reset-password', authRateLimiter, validateBody(resetPasswordSchema), authCtrl.resetPassword);
router.post('/auth/verify-email', (_req, res) =>
  sendSuccess(res, { verified: true, mode: 'local-policy' }, 'Local demo uses college code & admin approval policy')
);

// Platform Admin routes (strictly isolated PLATFORM scope)
router.post(
  '/platform/colleges',
  requireAuth,
  requirePlatformAdmin,
  validateBody(createCollegeSchema),
  platformCtrl.createCollege
);
router.get('/platform/colleges', requireAuth, requirePlatformAdmin, platformCtrl.listColleges);
router.get('/platform/colleges/:id', requireAuth, requirePlatformAdmin, platformCtrl.getCollegeDetails);
router.patch('/platform/colleges/:id/status', requireAuth, requirePlatformAdmin, platformCtrl.updateCollegeStatus);
router.post('/platform/colleges/:id/admins', requireAuth, requirePlatformAdmin, platformCtrl.assignCollegeAdmin);
router.get('/platform/admins', requireAuth, requirePlatformAdmin, platformCtrl.listPlatformCollegeAdmins);
router.get('/platform/analytics', requireAuth, requirePlatformAdmin, analyticsCtrl.getPlatformAnalytics);
router.get('/platform/audit-logs', requireAuth, requirePlatformAdmin, platformCtrl.listPlatformAuditLogs);

// College-level settings, locations, users & audit logs
router.get('/college/profile', requireAuth, requireTenant, collegeCtrl.getCollegeProfile);
router.patch(
  '/college/profile',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  validateBody(updateCollegeProfileSchema),
  collegeCtrl.updateCollegeProfile
);
router.get('/college/locations', requireAuth, requireTenant, collegeCtrl.listLocations);
router.post(
  '/college/locations',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  validateBody(createLocationSchema),
  collegeCtrl.createLocation
);
router.patch(
  '/college/locations/:id/toggle',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  collegeCtrl.toggleLocationStatus
);
router.get(
  '/college/users',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  collegeCtrl.listCollegeUsers
);
router.patch(
  '/college/users/:id/status',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  collegeCtrl.updateCollegeUserStatus
);
router.get(
  '/college/audit-logs',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  collegeCtrl.listCollegeAuditLogs
);

// Reports (tenant-scoped)
router.post(
  '/reports',
  requireAuth,
  requireTenant,
  validateBody(createReportSchema),
  reportCtrl.createReport
);
router.get('/reports', requireAuth, requireTenant, reportCtrl.listReports);
router.get('/reports/:id', requireAuth, requireTenant, reportCtrl.getReportById);
router.patch(
  '/reports/:id',
  requireAuth,
  requireTenant,
  validateBody(updateReportSchema),
  reportCtrl.updateReport
);
router.delete('/reports/:id', requireAuth, requireTenant, reportCtrl.deleteReport);
router.patch(
  '/reports/:id/status',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  reportCtrl.moderateReportStatus
);
router.post(
  '/reports/:id/images',
  requireAuth,
  requireTenant,
  uploadMiddleware.array('images', 5),
  reportCtrl.uploadReportImages
);
router.get('/reports/:id/matches', requireAuth, requireTenant, reportCtrl.getReportMatches);

// Controlled tenant-isolated image streaming
router.get(
  '/uploads/:tenantId/:reportId/:filename',
  requireAuth,
  reportCtrl.serveReportImage
);

// Smart Matches (tenant-scoped)
router.get('/matches', requireAuth, requireTenant, matchCtrl.listMyMatches);
router.get('/matches/:id', requireAuth, requireTenant, matchCtrl.getMatchById);
router.patch('/matches/:id/dismiss', requireAuth, requireTenant, matchCtrl.dismissMatch);

// Claims (tenant-scoped)
router.post(
  '/claims',
  requireAuth,
  requireTenant,
  validateBody(createClaimSchema),
  claimCtrl.createClaim
);
router.get('/claims/mine', requireAuth, requireTenant, claimCtrl.listMyClaims);
router.get(
  '/claims',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  claimCtrl.listCollegeClaims
);
router.get('/claims/:id', requireAuth, requireTenant, claimCtrl.getClaimById);
router.patch(
  '/claims/:id/review',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  validateBody(reviewClaimSchema),
  claimCtrl.handleReviewClaim
);
router.patch(
  '/claims/:id/complete',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  validateBody(completeClaimSchema),
  claimCtrl.handleCompleteClaim
);
router.patch('/claims/:id/cancel', requireAuth, requireTenant, claimCtrl.handleCancelClaim);

// Notifications (tenant-scoped)
router.get('/notifications', requireAuth, requireTenant, notifCtrl.listNotifications);
router.patch('/notifications/read-all', requireAuth, requireTenant, notifCtrl.markAllNotificationsRead);
router.patch('/notifications/:id/read', requireAuth, requireTenant, notifCtrl.markNotificationRead);

// College Admin Analytics
router.get(
  '/admin/analytics',
  requireAuth,
  requireTenant,
  requireCollegeRoles('COLLEGE_ADMIN'),
  analyticsCtrl.getCollegeAnalytics
);

export default router;
