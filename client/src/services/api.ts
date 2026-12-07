const API_BASE = '/api/v1';

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T; message: string; meta?: Record<string, any> }> {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Attach double-submit CSRF header for state-changing requests
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCookie('findit_csrf');
    if (csrf) {
      headers.set('X-CSRF-Token', csrf);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include'
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      payload.message || `Request failed (${res.status})`,
      res.status,
      payload.code,
      payload.details
    );
  }

  return {
    data: payload.data as T,
    message: payload.message || 'OK',
    meta: payload.meta
  };
}

export const api = {
  // Public
  getPublicColleges: () => request<{ colleges: any[] }>('/public/colleges'),
  getPublicCollege: (slug: string) => request<{ college: any }>(`/public/colleges/${slug}`),

  // Auth
  getCsrf: () => request<{ csrfToken: string }>('/auth/csrf-token'),
  me: () => request<{ user: any; college: any }>('/auth/me'),
  login: (body: { collegeSlug?: string; collegeCode?: string; email: string; password: string }) =>
    request<{ user: any; college: any }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  platformLogin: (body: { email: string; password: string }) =>
    request<{ user: any }>('/auth/platform-login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: Record<string, unknown>) =>
    request<{ requiresApproval: boolean; user: any; college: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateProfile: (body: Record<string, unknown>) =>
    request<{ user: any }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  forgotPassword: (body: { collegeCode: string; email: string }) =>
    request<{ requested: boolean; demoResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  resetPassword: (body: { collegeCode: string; email: string; token: string; newPassword: string }) =>
    request('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),

  // College & Locations
  getCollegeProfile: () => request<{ college: any }>('/college/profile'),
  updateCollegeProfile: (body: Record<string, unknown>) =>
    request<{ college: any }>('/college/profile', { method: 'PATCH', body: JSON.stringify(body) }),
  getLocations: (includeInactive = false) =>
    request<{ locations: any[] }>(`/college/locations${includeInactive ? '?includeInactive=true' : ''}`),
  createLocation: (body: Record<string, unknown>) =>
    request<{ location: any }>('/college/locations', { method: 'POST', body: JSON.stringify(body) }),
  toggleLocation: (id: string) =>
    request<{ location: any }>(`/college/locations/${id}/toggle`, { method: 'PATCH' }),
  getCollegeUsers: (status?: string) =>
    request<{ users: any[] }>(`/college/users${status ? `?status=${status}` : ''}`),
  updateCollegeUser: (id: string, body: { status?: string; role?: string }) =>
    request<{ user: any }>(`/college/users/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),

  // Reports
  listReports: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'ALL') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ reports: any[] }>(`/reports${suffix}`);
  },
  getReport: (id: string) => request<{ report: any }>(`/reports/${id}`),
  createReport: (body: Record<string, unknown>) =>
    request<{ report: any; matchesGenerated: number }>('/reports', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
  updateReport: (id: string, body: Record<string, unknown>) =>
    request<{ report: any; matchesUpdated: number }>(`/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body)
    }),
  deleteReport: (id: string) => request(`/reports/${id}`, { method: 'DELETE' }),
  moderateReport: (id: string, body: { status: string; note?: string }) =>
    request<{ report: any }>(`/reports/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
  uploadReportImages: (id: string, files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append('images', f));
    return request<{ images: any[] }>(`/reports/${id}/images`, { method: 'POST', body: form });
  },
  getReportMatches: (id: string) => request<{ matches: any[] }>(`/reports/${id}/matches`),

  // Matches
  listMatches: (params: Record<string, string | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'ALL') qs.set(k, v);
    });
    return request<{ matches: any[] }>(`/matches${qs.toString() ? `?${qs.toString()}` : ''}`);
  },
  getMatch: (id: string) => request<{ match: any }>(`/matches/${id}`),
  dismissMatch: (id: string) => request<{ match: any }>(`/matches/${id}/dismiss`, { method: 'PATCH' }),

  // Claims
  createClaim: (body: Record<string, unknown>) =>
    request<{ claim: any }>('/claims', { method: 'POST', body: JSON.stringify(body) }),
  listMyClaims: () => request<{ claims: any[] }>('/claims/mine'),
  listCollegeClaims: (status?: string) =>
    request<{ claims: any[] }>(`/claims${status && status !== 'ALL' ? `?status=${status}` : ''}`),
  getClaim: (id: string) => request<{ claim: any }>(`/claims/${id}`),
  reviewClaim: (id: string, body: { decision: string; reviewNotes?: string }) =>
    request<{ claim: any }>(`/claims/${id}/review`, { method: 'PATCH', body: JSON.stringify(body) }),
  completeClaim: (id: string, body: { handoverNotes?: string }) =>
    request<{ claim: any }>(`/claims/${id}/complete`, { method: 'PATCH', body: JSON.stringify(body) }),
  cancelClaim: (id: string) => request<{ claim: any }>(`/claims/${id}/cancel`, { method: 'PATCH' }),

  // Notifications
  listNotifications: () => request<{ notifications: any[]; unreadCount: number }>('/notifications'),
  markNotificationRead: (id: string) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),

  // Analytics
  getCollegeAnalytics: () => request<any>('/admin/analytics'),

  // Platform Admin
  listPlatformColleges: () => request<{ colleges: any[] }>('/platform/colleges'),
  createPlatformCollege: (body: Record<string, unknown>) =>
    request<{ college: any }>('/platform/colleges', { method: 'POST', body: JSON.stringify(body) }),
  getPlatformCollege: (id: string) => request<any>(`/platform/colleges/${id}`),
  updateCollegeStatus: (id: string, status: string) =>
    request(`/platform/colleges/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  assignCollegeAdmin: (id: string, body: { name: string; email: string; password: string }) =>
    request(`/platform/colleges/${id}/admins`, { method: 'POST', body: JSON.stringify(body) }),
  listPlatformAdmins: () => request<{ admins: any[] }>('/platform/admins'),
  getPlatformAnalytics: () => request<any>('/platform/analytics'),
  listPlatformAuditLogs: () => request<{ logs: any[] }>('/platform/audit-logs')
};

export function reportImageUrl(storagePath: string): string {
  return `/api/v1/uploads/${storagePath}`;
}
