import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { CheckCircle2, Lock, MapPin, Plus, XCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, StatusBadge } from '../../components/ui/DesignSystem';
import { api, ApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { ClaimItem, LocationItem, ReportItem } from '../../types';

const CHART_COLORS = ['#0D9488', '#0B192C', '#38BDF8', '#F59E0B', '#FB7185', '#6366F1'];

export function CollegeAdminDashboardPage() {
  const { data } = useQuery({
    queryKey: ['college-analytics'],
    queryFn: () => api.getCollegeAnalytics()
  });
  const overview = data?.data?.overview || {};
  const byCategory = data?.data?.byCategory || [];

  return (
    <DashboardLayout title="College Admin Overview">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Lost Reports', value: overview.totalLost ?? 0 },
            { label: 'Total Found Reports', value: overview.totalFound ?? 0 },
            { label: 'Pending Claims', value: overview.pendingClaims ?? 0 },
            { label: 'Recovery Rate', value: `${overview.recoveryRate ?? 0}%` }
          ].map((m) => (
            <Card key={m.label} className="p-5">
              <p className="text-xs font-semibold text-slate-500">{m.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{m.value}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-base font-bold text-navy-900 mb-4">Reports by Category</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="lost" fill="#FB7185" name="Lost" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="found" fill="#0D9488" name="Found" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-navy-900">Quick Governance Actions</h2>
              <p className="text-xs text-slate-500 mt-1">
                Review ownership claims, moderate reports, approve pending students, or log security-desk items.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
              <Link to="/college-admin/claims"><Button className="w-full" variant="secondary">Review Claims ({overview.pendingClaims ?? 0})</Button></Link>
              <Link to="/college-admin/reports"><Button className="w-full" variant="primary">Moderate Reports</Button></Link>
              <Link to="/college-admin/users"><Button className="w-full" variant="outline">Manage Users</Button></Link>
              <Link to="/app/reports/found"><Button className="w-full" variant="outline">Log Found (Security)</Button></Link>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function CollegeAdminReportsPage() {
  const [type, setType] = useState('ALL');
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const { data } = useQuery({
    queryKey: ['admin-reports', type],
    queryFn: () => api.listReports({ type, limit: 50 })
  });
  const reports: ReportItem[] = data?.data?.reports || [];

  const moderate = async (id: string, status: string) => {
    try {
      await api.moderateReport(id, { status });
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      notify(`Report marked ${status}`, 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Action failed', 'error');
    }
  };

  return (
    <DashboardLayout title="College Reports Moderation">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {['ALL', 'LOST', 'FOUND'].map((t) => (
              <Button key={t} size="sm" variant={type === t ? 'primary' : 'outline'} onClick={() => setType(t)}>
                {t}
              </Button>
            ))}
          </div>
          <Link to="/app/reports/found">
            <Button size="sm" variant="secondary">+ Log Found Item (Security Desk)</Button>
          </Link>
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-navy-900">
                    <Link to={`/app/reports/${r._id}`} className="hover:text-teal-700 underline-offset-2 hover:underline">
                      {r.item.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={r.type} /></td>
                  <td className="px-4 py-3 text-slate-600">{r.item.category}</td>
                  <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-slate-500">{new Date(r.eventDate).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {r.status !== 'FLAGGED' && r.status !== 'RETURNED' && (
                      <button type="button" onClick={() => moderate(r._id, 'FLAGGED')} className="text-rose-600 font-semibold hover:underline">
                        Flag
                      </button>
                    )}
                    {r.status !== 'CLOSED' && r.status !== 'RETURNED' && (
                      <button type="button" onClick={() => moderate(r._id, 'CLOSED')} className="text-slate-600 font-semibold hover:underline">
                        Close
                      </button>
                    )}
                    {r.status === 'FLAGGED' && (
                      <button type="button" onClick={() => moderate(r._id, 'OPEN')} className="text-teal-700 font-semibold hover:underline">
                        Reopen
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function CollegeAdminClaimsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data } = useQuery({
    queryKey: ['admin-claims'],
    queryFn: () => api.listCollegeClaims()
  });
  const claims: ClaimItem[] = data?.data?.claims || [];

  const review = async (id: string, decision: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED') => {
    try {
      await api.reviewClaim(id, { decision, reviewNotes: notes[id] });
      queryClient.invalidateQueries({ queryKey: ['admin-claims'] });
      queryClient.invalidateQueries({ queryKey: ['college-analytics'] });
      notify(`Claim ${decision.toLowerCase()}`, 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Review failed', 'error');
    }
  };

  const complete = async (id: string) => {
    try {
      await api.completeClaim(id, { handoverNotes: notes[id] || 'Verified student ID and handed over item.' });
      queryClient.invalidateQueries({ queryKey: ['admin-claims'] });
      queryClient.invalidateQueries({ queryKey: ['college-analytics'] });
      notify('Physical handover confirmed! Reports marked RETURNED.', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Completion failed', 'error');
    }
  };

  return (
    <DashboardLayout title="Claims Verification & Handover">
      <div className="space-y-4">
        {claims.map((c) => (
          <Card key={c._id} className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={c.status} />
                  <span className="text-xs text-slate-500">
                    Claimant: <strong>{c.claimantId?.name}</strong> ({c.claimantId?.email})
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-navy-900">
                  Found Item: {c.foundReportId?.item?.name}
                </h3>
              </div>
              <span className="text-xs text-slate-400">{new Date(c.createdAt).toLocaleString()}</span>
            </div>

            {/* Side-by-side Private Verification vs Claimant Proof */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                <p className="font-bold text-amber-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Found Report Private Verification Clue
                </p>
                <p className="text-amber-950">
                  {c.foundReportId?.privateVerification?.description || 'No private clue recorded on found report.'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
                <p className="font-bold text-sky-900">Claimant’s Submitted Proof</p>
                <p className="text-sky-950">{c.proofDescription}</p>
              </div>
            </div>

            {['PENDING', 'UNDER_REVIEW', 'APPROVED'].includes(c.status) && (
              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <input
                  value={notes[c._id] || ''}
                  onChange={(e) => setNotes({ ...notes, [c._id]: e.target.value })}
                  placeholder="Optional review or handover notes..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
                />
                {['PENDING', 'UNDER_REVIEW'].includes(c.status) && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => review(c._id, 'APPROVED')}>
                      <CheckCircle2 className="w-4 h-4" /> Approve &amp; Reserve
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => review(c._id, 'REJECTED')}>
                      <XCircle className="w-4 h-4" /> Reject
                    </Button>
                  </div>
                )}
                {c.status === 'APPROVED' && (
                  <Button size="sm" variant="primary" onClick={() => complete(c._id)}>
                    Confirm Physical Handover
                  </Button>
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
    </DashboardLayout>
  );
}

export function CollegeAdminUsersPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { data } = useQuery({
    queryKey: ['college-users'],
    queryFn: () => api.getCollegeUsers()
  });
  const users = data?.data?.users || [];

  const setStatus = async (id: string, status: string) => {
    try {
      await api.updateCollegeUser(id, { status });
      queryClient.invalidateQueries({ queryKey: ['college-users'] });
      notify(`User status updated to ${status}`, 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Update failed', 'error');
    }
  };

  return (
    <DashboardLayout title="Campus Users">
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u: any) => (
              <tr key={u._id}>
                <td className="px-4 py-3 font-semibold text-navy-900">{u.name}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">{u.role}</td>
                <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
                <td className="px-4 py-3 text-right space-x-2">
                  {u.status === 'PENDING_APPROVAL' && (
                    <Button size="sm" variant="secondary" onClick={() => setStatus(u._id, 'ACTIVE')}>Approve</Button>
                  )}
                  {u.status === 'ACTIVE' && u.role !== 'COLLEGE_ADMIN' && (
                    <Button size="sm" variant="outline" onClick={() => setStatus(u._id, 'SUSPENDED')}>Suspend</Button>
                  )}
                  {u.status === 'SUSPENDED' && (
                    <Button size="sm" variant="outline" onClick={() => setStatus(u._id, 'ACTIVE')}>Activate</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardLayout>
  );
}

export function CollegeAdminLocationsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { data } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: () => api.getLocations(true)
  });
  const locations: LocationItem[] = data?.data?.locations || [];

  const [form, setForm] = useState({ campusName: '', building: '', area: '', parentLocationId: '' });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createLocation({
        campusName: form.campusName,
        building: form.building,
        area: form.area || null,
        parentLocationId: form.parentLocationId || null
      });
      setForm({ campusName: '', building: '', area: '', parentLocationId: '' });
      queryClient.invalidateQueries({ queryKey: ['admin-locations'] });
      notify('Campus location added', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to add location', 'error');
    }
  };

  return (
    <DashboardLayout title="Campus Locations">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 h-fit space-y-4">
          <h2 className="text-base font-bold text-navy-900">Add Campus Location</h2>
          <form onSubmit={handleAdd} className="space-y-3">
            <input required placeholder="Campus Name (e.g. Main Campus)" value={form.campusName} onChange={(e) => setForm({ ...form, campusName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <input required placeholder="Building (e.g. Academic Block)" value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <input placeholder="Specific Area / Room (e.g. Library)" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs" />
            <select value={form.parentLocationId} onChange={(e) => setForm({ ...form, parentLocationId: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="">No parent location (Top level)</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>{l.building}{l.area ? ` - ${l.area}` : ''}</option>
              ))}
            </select>
            <Button type="submit" size="sm" className="w-full"><Plus className="w-4 h-4" /> Add Location</Button>
          </form>
        </Card>

        <Card className="lg:col-span-2 p-6 space-y-3">
          <h2 className="text-base font-bold text-navy-900">Configured Locations ({locations.length})</h2>
          <div className="divide-y divide-slate-100">
            {locations.map((l) => (
              <div key={l._id} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-teal-600" />
                  <div>
                    <p className="font-bold text-navy-900">{l.building}{l.area ? ` — ${l.area}` : ''}</p>
                    <p className="text-slate-500">{l.campusName}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await api.toggleLocation(l._id);
                    queryClient.invalidateQueries({ queryKey: ['admin-locations'] });
                  }}
                >
                  {l.isActive ? 'Disable' : 'Enable'}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function CollegeAdminAnalyticsPage() {
  const { data } = useQuery({
    queryKey: ['college-analytics-full'],
    queryFn: () => api.getCollegeAnalytics()
  });

  const overview = data?.data?.overview || {};
  const byCategory = data?.data?.byCategory || [];
  const byLocation = data?.data?.byLocation || [];
  const trends = data?.data?.trendsOverTime || [];

  return (
    <DashboardLayout title="College Analytics (MongoDB Aggregations)">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Lost', value: overview.totalLost ?? 0 },
            { label: 'Found', value: overview.totalFound ?? 0 },
            { label: 'Open', value: overview.openReports ?? 0 },
            { label: 'Returned', value: overview.returnedItems ?? 0 },
            { label: 'Recovery Rate', value: `${overview.recoveryRate ?? 0}%` }
          ].map((s) => (
            <Card key={s.label} className="p-4">
              <p className="text-xs text-slate-500 font-semibold">{s.label}</p>
              <p className="text-2xl font-extrabold text-navy-900 mt-1">{s.value}</p>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-sm font-bold text-navy-900 mb-4">Category Distribution</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCategory} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={85} label>
                    {byCategory.map((_: any, idx: number) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-sm font-bold text-navy-900 mb-4">Reports by Campus Location</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byLocation} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="label" type="category" width={130} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#0B192C" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card className="p-6">
          <h2 className="text-sm font-bold text-navy-900 mb-4">30-Day Reporting &amp; Recovery Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="lost" stroke="#FB7185" fill="#FFE4E6" name="Lost" />
                <Area type="monotone" dataKey="found" stroke="#0D9488" fill="#CCFBF1" name="Found" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function CollegeAdminSettingsPage() {
  const { notify } = useToast();
  const { data } = useQuery({
    queryKey: ['college-profile-settings'],
    queryFn: () => api.getCollegeProfile()
  });
  const college = data?.data?.college;

  const [desk, setDesk] = useState('');
  const [policy, setPolicy] = useState('OPEN_CODE');

  React.useEffect(() => {
    if (college) {
      setDesk(college.campusInfo?.lostAndFoundDesk || '');
      setPolicy(college.registrationPolicy || 'OPEN_CODE');
    }
  }, [college]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateCollegeProfile({
        registrationPolicy: policy,
        campusInfo: { ...college?.campusInfo, lostAndFoundDesk: desk }
      });
      notify('College settings saved', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Save failed', 'error');
    }
  };

  return (
    <DashboardLayout title="College Settings">
      <Card className="max-w-2xl p-6 space-y-5">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Policy</label>
            <select value={policy} onChange={(e) => setPolicy(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white">
              <option value="OPEN_CODE">College Code Only (Immediate Activation)</option>
              <option value="DOMAIN_RESTRICTED">Approved Email Domains Only</option>
              <option value="ADMIN_APPROVAL">Require College Admin Approval</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Physical Lost &amp; Found Desk Location</label>
            <input value={desk} onChange={(e) => setDesk(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
          <Button type="submit">Save Settings</Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}
