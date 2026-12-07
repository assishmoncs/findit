import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

export function ProtectedRoute({
  allowedRoles,
  children
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying workspace session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={allowedRoles.includes('PLATFORM_ADMIN') ? '/platform-admin/login' : '/login'} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'PLATFORM_ADMIN'
        ? '/platform-admin/dashboard'
        : user.role === 'COLLEGE_ADMIN'
          ? '/college-admin/dashboard'
          : '/app/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
