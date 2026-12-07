import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Compass, Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'PLATFORM_ADMIN'
      ? '/platform-admin/dashboard'
      : user?.role === 'COLLEGE_ADMIN'
        ? '/college-admin/dashboard'
        : '/app/dashboard';

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'How It Works', to: '/how-it-works' },
    { label: 'Features', to: '/features' },
    { label: 'For Colleges', to: '/for-colleges' },
    { label: 'About', to: '/about' }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 glass-nav">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between" aria-label="Primary navigation">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-navy-900 flex items-center justify-center shadow-sm group-hover:bg-teal-600 transition-colors">
              <Compass className="w-5 h-5 text-teal-400 group-hover:text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-navy-900">FindIt</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                Multi-Campus
              </span>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-7">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-navy-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors"
              >
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/colleges"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 shadow-sm transition-colors"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </nav>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800"
              >
                Login
              </Link>
              <Link
                to="/colleges"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-navy-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
                <Compass className="w-4 h-4 text-teal-400" />
              </div>
              <span className="text-lg font-bold text-white">FindIt</span>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              One platform. Multiple colleges. Lost things found. Built with strict multi-tenant
              MongoDB isolation, explainable weighted item matching, and verified claim handovers.
            </p>
            <p className="text-xs text-slate-500">
              Demonstration colleges (VIT Chennai, CUSAT, Amrita University) are seeded for local
              multi-tenant evaluation and do not imply official institutional endorsement.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Platform</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/how-it-works" className="hover:text-teal-400 transition-colors">How It Works</Link></li>
              <li><Link to="/features" className="hover:text-teal-400 transition-colors">Features</Link></li>
              <li><Link to="/for-colleges" className="hover:text-teal-400 transition-colors">For Colleges</Link></li>
              <li><Link to="/colleges" className="hover:text-teal-400 transition-colors">Select Campus</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">Governance</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-teal-400 transition-colors">About FindIt</Link></li>
              <li><Link to="/privacy" className="hover:text-teal-400 transition-colors">Privacy & Isolation</Link></li>
              <li><Link to="/terms" className="hover:text-teal-400 transition-colors">Terms of Use</Link></li>
              <li><Link to="/platform-admin/login" className="hover:text-teal-400 transition-colors">Platform Admin</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-5 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} FindIt – Multi-College Smart Lost &amp; Found Platform. Locally hosted with Docker Compose.
        </div>
      </footer>
    </div>
  );
}
