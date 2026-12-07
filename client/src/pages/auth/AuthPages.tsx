import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Building2, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { MarketingLayout } from '../../layouts/MarketingLayout';
import { Button, Card } from '../../components/ui/DesignSystem';
import { SEOHead } from '../../components/ui/SEOHead';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CollegeSummary } from '../../types';

export function CollegeSelectorPage() {
  const [colleges, setColleges] = useState<CollegeSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPublicColleges()
      .then((res) => setColleges(res.data.colleges))
      .finally(() => setLoading(false));
  }, []);

  return (
    <MarketingLayout>
      <SEOHead
        title="Select Your College – FindIt"
        description="Choose your campus environment to log in or register on FindIt."
        noIndex
      />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-xl mx-auto">
          <h1 className="text-3xl font-extrabold text-navy-900">Select Your College Environment</h1>
          <p className="mt-2 text-sm text-slate-600">
            Every institution runs in an isolated workspace. Choose your college below to sign in or register.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
          {loading
            ? [1, 2, 3].map((i) => <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse" />)
            : colleges.map((c) => (
                <Card key={c._id} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-navy-900 text-teal-400 flex items-center justify-center">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <h2 className="mt-4 text-base font-bold text-navy-900">{c.name}</h2>
                    <p className="text-xs font-mono text-slate-500 mt-1">Code: {c.collegeCode}</p>
                  </div>
                  <div className="mt-6 flex flex-col gap-2">
                    <Link
                      to={`/c/${c.slug}/login`}
                      className="w-full text-center px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
                    >
                      Sign In
                    </Link>
                    <Link
                      to={`/c/${c.slug}/register`}
                      className="w-full text-center px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      Register Student
                    </Link>
                  </div>
                </Card>
              ))}
        </div>

        <div className="mt-10 text-center">
          <Link to="/platform-admin/login" className="text-xs font-semibold text-slate-500 hover:text-navy-900 underline">
            Are you a FindIt Platform Administrator? Sign in here
          </Link>
        </div>
      </section>
    </MarketingLayout>
  );
}

export function CollegeLoginPage() {
  const { collegeSlug } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { notify } = useToast();

  const [college, setCollege] = useState<CollegeSummary | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!collegeSlug) return;
    api.getPublicCollege(collegeSlug).then((r) => setCollege(r.data.college)).catch(() => undefined);
  }, [collegeSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.login({ collegeSlug, email, password });
      setSession(res.data.user, res.data.college);
      notify(`Welcome back to ${res.data.college.name}!`, 'success');
      navigate(res.data.user.role === 'COLLEGE_ADMIN' ? '/college-admin/dashboard' : '/app/dashboard');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Login failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title={`Sign In – ${college?.name || 'FindIt'}`} description="Campus login." noIndex />
      <section className="max-w-md mx-auto px-4 py-16">
        <Card className="p-8 space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold border border-teal-200">
              <Building2 className="w-3.5 h-3.5" /> {college?.name || collegeSlug}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-navy-900">Sign in to your campus</h1>
            <p className="text-xs text-slate-500 mt-1">
              Your session is strictly isolated to this institution’s FindIt workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.demo"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs text-teal-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none"
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Signing in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600 space-y-2">
            <p>
              New to {college?.name || 'this campus'}?{' '}
              <Link to={`/c/${collegeSlug}/register`} className="font-semibold text-teal-700 hover:underline">
                Create an account
              </Link>
            </p>
            <p>
              <Link to="/colleges" className="text-slate-400 hover:text-slate-600">
                Switch college
              </Link>
            </p>
          </div>
        </Card>
      </section>
    </MarketingLayout>
  );
}

export function CollegeRegisterPage() {
  const { collegeSlug } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { notify } = useToast();

  const [college, setCollege] = useState<CollegeSummary | null>(null);
  const [form, setForm] = useState({
    collegeCode: '',
    name: '',
    email: '',
    password: '',
    department: '',
    campusIdNumber: ''
  });
  const [pendingMsg, setPendingMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!collegeSlug) return;
    api.getPublicCollege(collegeSlug).then((r) => {
      setCollege(r.data.college);
      setForm((prev) => ({ ...prev, collegeCode: r.data.college.collegeCode || '' }));
    });
  }, [collegeSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.register(form);
      if (res.data.requiresApproval) {
        setPendingMsg(res.message);
        notify('Registration submitted for administrator approval.', 'info');
      } else {
        setSession(res.data.user, res.data.college);
        notify('Account created! Welcome to FindIt.', 'success');
        navigate('/app/dashboard');
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Registration failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title={`Register – ${college?.name || 'FindIt'}`} description="Student registration." noIndex />
      <section className="max-w-md mx-auto px-4 py-14">
        <Card className="p-8 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-semibold border border-teal-200">
              <Building2 className="w-3.5 h-3.5" /> {college?.name || collegeSlug}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-navy-900">Campus Registration</h1>
            <p className="text-xs text-slate-500 mt-1">
              Enter your college code and details to join your campus lost-and-found workspace.
            </p>
          </div>

          {pendingMsg ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-3">
              <p className="font-semibold">Approval Required</p>
              <p>{pendingMsg}</p>
              <Link to={`/c/${collegeSlug}/login`} className="inline-block font-semibold text-teal-700 underline">
                Return to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">College Code</label>
                <input
                  required
                  value={form.collegeCode}
                  onChange={(e) => setForm({ ...form, collegeCode: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="CSE / ECE"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Campus ID</label>
                  <input
                    value={form.campusIdNumber}
                    onChange={(e) => setForm({ ...form, campusIdNumber: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 8 chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? 'Creating account...' : 'Create Campus Account'}
              </Button>
            </form>
          )}
        </Card>
      </section>
    </MarketingLayout>
  );
}

export function PlatformAdminLoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.platformLogin({ email, password });
      setSession(res.data.user, null);
      notify('Platform Admin authenticated', 'success');
      navigate('/platform-admin/dashboard');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title="Platform Admin Login – FindIt" description="Platform governance console." noIndex />
      <section className="max-w-md mx-auto px-4 py-16">
        <Card className="p-8 space-y-6 border-navy-900/20">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-navy-900 text-teal-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Isolated Platform Scope
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-navy-900">Platform Administrator</h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage participating colleges, assign college administrators, and inspect platform audit logs.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              <Lock className="w-4 h-4" /> {submitting ? 'Authenticating...' : 'Sign In to Platform Console'}
            </Button>
          </form>
        </Card>
      </section>
    </MarketingLayout>
  );
}

export function ForgotPasswordPage() {
  const { notify } = useToast();
  const [collegeCode, setCollegeCode] = useState('VITCHN2026');
  const [email, setEmail] = useState('');
  const [demoToken, setDemoToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.forgotPassword({ collegeCode, email });
      setDemoToken(res.data.demoResetToken || null);
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Request failed', 'error');
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title="Forgot Password – FindIt" description="Reset campus password." noIndex />
      <section className="max-w-md mx-auto px-4 py-16">
        <Card className="p-8 space-y-5">
          <h1 className="text-2xl font-extrabold text-navy-900">Forgot Password</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">College Code</label>
              <input required value={collegeCode} onChange={(e) => setCollegeCode(e.target.value.toUpperCase())} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
            </div>
            <Button type="submit" className="w-full">Generate Reset Token</Button>
          </form>
          {demoToken && (
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-xs space-y-2">
              <p className="font-bold text-teal-900">Local Demo Reset Token (valid 30 min):</p>
              <code className="block break-all bg-white p-2 rounded border border-teal-200">{demoToken}</code>
              <Link to={`/reset-password?collegeCode=${collegeCode}&email=${encodeURIComponent(email)}&token=${demoToken}`} className="inline-flex items-center gap-1 font-semibold text-teal-800 underline">
                Proceed to Reset Password <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </Card>
      </section>
    </MarketingLayout>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const params = new URLSearchParams(window.location.search);
  const [form, setForm] = useState({
    collegeCode: params.get('collegeCode') || '',
    email: params.get('email') || '',
    token: params.get('token') || '',
    newPassword: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.resetPassword(form);
      notify('Password updated! You can now log in.', 'success');
      navigate('/colleges');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Reset failed', 'error');
    }
  };

  return (
    <MarketingLayout>
      <SEOHead title="Reset Password – FindIt" description="Set a new password." noIndex />
      <section className="max-w-md mx-auto px-4 py-16">
        <Card className="p-8 space-y-5">
          <div className="flex items-center gap-2 text-navy-900">
            <KeyRound className="w-5 h-5 text-teal-600" />
            <h1 className="text-2xl font-extrabold">Set New Password</h1>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <input required placeholder="College Code" value={form.collegeCode} onChange={(e) => setForm({ ...form, collegeCode: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase" />
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
            <input required placeholder="Reset Token" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono" />
            <input type="password" required minLength={8} placeholder="New Password (min 8 chars)" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
            <Button type="submit" className="w-full">Reset Password</Button>
          </form>
        </Card>
      </section>
    </MarketingLayout>
  );
}
