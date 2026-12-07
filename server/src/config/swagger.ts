export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'FindIt Multi-College Lost & Found API',
    version: '1.0.0',
    description:
      'Multi-tenant REST API powering FindIt with tenant-isolated MongoDB queries, weighted smart item matching, atomic claim verification, local persistent image uploads, and aggregation analytics.'
  },
  servers: [{ url: '/api/v1', description: 'FindIt API v1 (via Nginx proxy)' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'findit_token' }
    }
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'API & MongoDB health check',
        responses: { '200': { description: 'Healthy' } }
      }
    },
    '/public/colleges': {
      get: {
        tags: ['Public'],
        summary: 'List active participating colleges (public metadata only)',
        responses: { '200': { description: 'List of active colleges' } }
      }
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a campus user using a valid college code',
        responses: { '201': { description: 'Registered or pending approval' } }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate a college user or college admin',
        responses: { '200': { description: 'Authenticated' } }
      }
    },
    '/auth/platform-login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate a Platform Admin (separate platform scope)',
        responses: { '200': { description: 'Authenticated' } }
      }
    },
    '/auth/logout': {
      post: {
        tags: ['Authentication'],
        summary: 'Clear session cookie',
        responses: { '200': { description: 'Logged out' } }
      }
    },
    '/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Get authenticated user & tenant profile',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Profile returned' } }
      }
    },
    '/platform/colleges': {
      get: {
        tags: ['Platform Admin'],
        summary: 'List all colleges with tenant counts',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Colleges list' } }
      },
      post: {
        tags: ['Platform Admin'],
        summary: 'Create a new college tenant and optional initial College Admin',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '201': { description: 'College created' } }
      }
    },
    '/platform/analytics': {
      get: {
        tags: ['Platform Admin'],
        summary: 'Platform-wide MongoDB aggregation analytics',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Platform stats' } }
      }
    },
    '/college/profile': {
      get: {
        tags: ['College'],
        summary: 'Get current tenant college profile',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'College profile' } }
      },
      patch: {
        tags: ['College'],
        summary: 'Update college settings (College Admin only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Updated' } }
      }
    },
    '/college/locations': {
      get: {
        tags: ['College'],
        summary: 'List campus locations for current tenant',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Locations list' } }
      },
      post: {
        tags: ['College'],
        summary: 'Add hierarchical campus location (College Admin only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '201': { description: 'Location created' } }
      }
    },
    '/reports': {
      get: {
        tags: ['Reports'],
        summary: 'Search, filter, sort, and paginate tenant reports',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Paginated reports' } }
      },
      post: {
        tags: ['Reports'],
        summary: 'Submit a LOST or FOUND report (triggers Smart Matching Engine)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '201': { description: 'Report created' } }
      }
    },
    '/reports/{id}': {
      get: {
        tags: ['Reports'],
        summary: 'Get single report details (private verification restricted to owner/admin)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Report details' } }
      },
      patch: {
        tags: ['Reports'],
        summary: 'Edit report and recalculate matches',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Report updated' } }
      },
      delete: {
        tags: ['Reports'],
        summary: 'Soft-delete report and clean up stored images',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Report deleted' } }
      }
    },
    '/reports/{id}/matches': {
      get: {
        tags: ['Matches'],
        summary: 'Get top 5 ranked smart matches for a report',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Ranked matches with score breakdown' } }
      }
    },
    '/matches': {
      get: {
        tags: ['Matches'],
        summary: 'List smart matches for current user or college',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Matches list' } }
      }
    },
    '/matches/{id}': {
      get: {
        tags: ['Matches'],
        summary: 'Get match details and full weighted score breakdown',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Match details' } }
      }
    },
    '/matches/{id}/dismiss': {
      patch: {
        tags: ['Matches'],
        summary: 'Dismiss a suggested match',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Match dismissed' } }
      }
    },
    '/claims': {
      post: {
        tags: ['Claims'],
        summary: 'Submit ownership verification claim for a found item',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '201': { description: 'Claim submitted' } }
      },
      get: {
        tags: ['Claims'],
        summary: 'List all tenant claims (College Admin only)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Claims list' } }
      }
    },
    '/claims/mine': {
      get: {
        tags: ['Claims'],
        summary: 'List claims submitted by the authenticated user',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'User claims' } }
      }
    },
    '/claims/{id}/review': {
      patch: {
        tags: ['Claims'],
        summary: 'Approve, reject, or mark claim under review (atomic reservation)',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Claim reviewed' } }
      }
    },
    '/claims/{id}/complete': {
      patch: {
        tags: ['Claims'],
        summary: 'Confirm physical handover and resolve reports/matches',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Handover completed' } }
      }
    },
    '/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List in-app notifications and unread count',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'Notifications list' } }
      }
    },
    '/admin/analytics': {
      get: {
        tags: ['Analytics'],
        summary: 'College-level MongoDB aggregation analytics',
        security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        responses: { '200': { description: 'College analytics' } }
      }
    }
  }
};
