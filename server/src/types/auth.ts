export type AuthScope = 'PLATFORM' | 'COLLEGE';
export type UserRole = 'PLATFORM_ADMIN' | 'COLLEGE_ADMIN' | 'CAMPUS_USER';

export interface AuthContext {
  userId: string;
  scope: AuthScope;
  role: UserRole;
  tenantId?: string;
  email: string;
  name: string;
}
