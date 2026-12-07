import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Compass,
  FilePlus2,
  FileSearch,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  ScrollText,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { SEOHead } from '../components/ui/SEOHead';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardLayout({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, college, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-badge'],
    queryFn: () => api.listNotifications(),
    enabled: Boolean(user && user.role !== 'PLATFORM_ADMIN'),
    refetchInterval: 30000
  });
  const unreadCount = notifData?.data?.unreadCount || 0;

  let navItems: NavItem[] = [];
  if (user?.role === 'PLATFORM_ADMIN') {
    navItems = [
      { label: 'Platform Overview', to: '/platform-admin/dashboard', icon: LayoutDashboard },
      { label: 'All Colleges', to: '/platform-admin/colleges', icon: Building2 },
      { label: 'Create College', to: '/platform-admin/colleges/new', icon: PlusCircle },
      { label: 'College Admins', to: '/platform-admin/users', icon: Users },
      { label: 'Platform Analytics', to: '/platform-admin/analytics', icon: BarChart3 },
      { label: 'Audit Logs', to: '/platform-admin/audit-logs', icon: ScrollText }
    ];
  } else if (user?.role === 'COLLEGE_ADMIN') {
    navItems = [
      { label: 'Overview', to: '/college-admin/dashboard', icon: LayoutDashboard },
      { label: 'Lost & Found Reports', to: '/college-admin/reports', icon: FolderKanban },
      { label: 'Claims Review', to: '/college-admin/claims', icon: ClipboardCheck },
      { label: 'Campus Users', to: '/college-admin/users', icon: Users },
      { label: 'Campus Locations', to: '/college-admin/locations', icon: MapPin },
      { label: 'Analytics', to: '/college-admin/analytics', icon: BarChart3 },
      { label: 'Settings', to: '/college-admin/settings', icon: Settings }
    ];
  } else {
    navItems = [
      { label: 'Dashboard', to: '/app/dashboard', icon: LayoutDashboard },
      { label: 'Browse Items', to: '/app/browse', icon: FileSearch },
      { label: 'Report Lost', to: '/app/reports/lost', icon: FilePlus2 },
      { label: 'Report Found', to: '/app/reports/found', icon: PlusCircle },
      { label: 'My Reports', to: '/app/my-reports', icon: FolderKanban },
      { label: 'My Matches', to: '/app/matches', icon: Sparkles },
      { label: 'My Claims', to: '/app/claims', icon: ShieldCheck },
      { label: 'Notifications', to: '/app/notifications', icon: Bell, badge: unreadCount },
      { label: 'Profile', to: '/app/profile', icon: UserCircle }
    ];
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-950 text-slate-200">
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
            <Compass className="w-4 h-4 text-teal-400" />
          </div>
          <span className="font-extrabold text-white tracking-tight">FindIt</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Tenant / Role Indicator */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="p-3 rounded-xl bg-white/5 border border-white/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
            {user?.role === 'PLATFORM_ADMIN'
              ? 'Platform Governance'
              : user?.role === 'COLLEGE_ADMIN'
                ? 'College Admin Workspace'
                : 'Campus Environment'}
          </p>
          <p className="text-sm font-semibold text-white truncate mt-0.5">
            {college ? college.name : 'FindIt Global Platform'}
          </p>
          {college && (
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">Code: {college.collegeCode}</p>
          )}
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <item.icon className="w-4 h-4 shrink-0" />
              {item.label}
            </span>
            {item.badge && item.badge > 0 ? (
              <span className="px-2 py-0.5 rounded-full bg-teal-500 text-navy-950 text-[11px] font-bold">
                {item.badge}
              </span>
            ) : null}
          </NavLink>
        ))}

        {/* Allow College Admin to also jump to Student view for testing/reporting if desired */}
        {user?.role === 'COLLEGE_ADMIN' && (
          <div className="pt-4 mt-4 border-t border-white/10">
            <Link
              to="/app/reports/found"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-teal-300 hover:bg-white/5"
            >
              <PlusCircle className="w-4 h-4" /> Log Found Item (Security Desk)
            </Link>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-2">
          <p className="text-xs font-semibold text-white truncate">{user?.name}</p>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 hover:text-rose-200 text-slate-300 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <SEOHead title={`${title} – FindIt`} description="FindIt private workspace." noIndex />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{sidebarContent}</div>
          <div className="flex-1 bg-navy-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-navy-900 truncate">{title}</h1>
          </div>
          {user?.role !== 'PLATFORM_ADMIN' && (
            <Link
              to="/app/notifications"
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-teal-500 ring-2 ring-white" />
              )}
            </Link>
          )}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
