import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Building2, PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, StatusBadge } from '../../components/ui/DesignSystem';
import { api, ApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { AuditLogItem, CollegeSummary } from '../../types';

export function PlatformOverviewPage() {
  const { data } = useQuery({
    queryKey: ['platform-analytics'],
    queryFn: () => api.getPlatformAnalytics()
  });
  const overview = data?.data?.overview || {};
  const reportsByCollege = data?.data?.reportsByCollege || [];

  return (
    <DashboardLayout title="Platform Overview">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Colleges', value: overview.totalColleges ?? 0 },
            { label: 'Active Colleges', value: overview.activeColleges ?? 0 },
            { label: 'Platform Users', value: overview.totalUsers ?? 0 },
            { label: 'Total Reports', value: overview.totalReports ?? 0 }
          ].map((s) => (
            <Card key={s.label} className="p-5">
              <p className="text-xs font-semibold text-slate-500">{s.label}</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{s.value}</p>
            </Card>
          ))}
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900">Activity Across Participating Colleges</h2>
            <Link to="/platform-admin/colleges/new">
              <Button size="sm" variant="secondary"><PlusCircle className="w-4 h-4" /> Onboard College</Button>
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reportsByCollege}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="collegeName" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="lost" fill="#FB7185" name="Lost" radius={[4, 4, 0, 0]} />
                <Bar dataKey="found" fill="#0D9488" name="Found" radius={[4, 4, 0, 0]} />
                <Bar dataKey="returned" fill="#0B192C" name="Returned" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}

export function PlatformCollegesPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { data } = useQuery({
    queryKey: ['platform-colleges'],
    queryFn: () => api.listPlatformColleges()
  });
  const colleges: CollegeSummary[] = data?.data?.colleges || [];

  const toggleStatus = async (c: CollegeSummary) => {
    const next = c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.updateCollegeStatus(c._id, next);
      queryClient.invalidateQueries({ queryKey: ['platform-colleges'] });
      notify(`${c.name} is now ${next}`, 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Status update failed', 'error');
    }
  };

  return (
    <DashboardLayout title="Participating Colleges">
      <div className="space-y-4">
        <div className="flex justify-end">
          <Link to="/platform-admin/colleges/new"><Button size="sm" variant="secondary">+ Create College</Button></Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {colleges.map((c) => (
            <Card key={c._id} className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-navy-900 text-teal-400 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <StatusBadge status={c.status} />
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900">{c.name}</h3>
                <p className="text-xs font-mono text-slate-500">/{c.slug} · {c.collegeCode}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-xl p-2.5 text-xs">
                <div><span className="font-bold text-navy-900 block">{c.stats?.users ?? 0}</span><span className="text-[10px] text-slate-500">Users</span></div>
                <div><span className="font-bold text-navy-900 block">{c.stats?.reports ?? 0}</span><span className="text-[10px] text-slate-500">Reports</span></div>
                <div><span className="font-bold text-teal-700 block">{c.stats?.returned ?? 0}</span><span className="text-[10px] text-slate-500">Returned</span></div>
              </div>
              <Button size="sm" variant={c.status === 'ACTIVE' ? 'outline' : 'secondary'} onClick={() => toggleStatus(c)} className="w-full">
                {c.status === 'ACTIVE' ? 'Suspend Tenant' : 'Activate Tenant'}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function CreateCollegePage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [form, setForm] = useState({
    name: '',
    slug: '',
    collegeCode: '',
    city: '',
    state: '',
    lostAndFoundDesk: '',
    adminName: '',
    adminEmail: '',
    adminPassword: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createPlatformCollege({
        name: form.name,
        slug: form.slug.toLowerCase(),
        collegeCode: form.collegeCode.toUpperCase(),
        campusInfo: {
          city: form.city,
          state: form.state,
          lostAndFoundDesk: form.lostAndFoundDesk
        },
        adminUser: form.adminEmail
          ? { name: form.adminName, email: form.adminEmail, password: form.adminPassword }
          : undefined
      });
      notify('New college tenant provisioned!', 'success');
      navigate('/platform-admin/colleges');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Creation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Onboard New College">
      <Card className="max-w-2xl mx-auto p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-lg font-bold text-navy-900">College Tenant Details</h2>
          <input required placeholder="College Name (e.g. NIT Trichy)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="URL Slug (e.g. nit-trichy)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            <input required placeholder="College Code (e.g. NITT2026)" value={form.collegeCode} onChange={(e) => setForm({ ...form, collegeCode: e.target.value.toUpperCase() })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
          <input placeholder="Physical Lost & Found Desk" value={form.lostAndFoundDesk} onChange={(e) => setForm({ ...form, lostAndFoundDesk: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />

          <h3 className="text-sm font-bold text-navy-900 pt-3 border-t border-slate-100">Initial College Administrator</h3>
          <input required placeholder="Admin Full Name" value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="email" placeholder="Admin Email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
            <input required type="password" minLength={8} placeholder="Temp Password (8+ chars)" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Provisioning...' : 'Create College Tenant'}
          </Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}

export function PlatformAdminsDirectoryPage() {
  const { data } = useQuery({
    queryKey: ['platform-college-admins'],
    queryFn: () => api.listPlatformAdmins()
  });
  const admins = data?.data?.admins || [];

  return (
    <DashboardLayout title="College Administrators">
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Administrator</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">College</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {admins.map((a: any) => (
              <tr key={a._id}>
                <td className="px-4 py-3 font-semibold text-navy-900">{a.name}</td>
                <td className="px-4 py-3 text-slate-600">{a.email}</td>
                <td className="px-4 py-3">{a.tenantId?.name || '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardLayout>
  );
}

export function PlatformAuditLogsPage() {
  const { data } = useQuery({
    queryKey: ['platform-audit-logs'],
    queryFn: () => api.listPlatformAuditLogs()
  });
  const logs: AuditLogItem[] = data?.data?.logs || [];

  return (
    <DashboardLayout title="Platform Audit Logs">
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">College</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 text-slate-500">{new Date(l.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 font-mono font-semibold text-navy-900">{l.action}</td>
                <td className="px-4 py-3">{l.actorRole}</td>
                <td className="px-4 py-3 text-slate-600">{l.targetType}</td>
                <td className="px-4 py-3">{typeof l.tenantId === 'object' && l.tenantId ? l.tenantId.name : 'Platform'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </DashboardLayout>
  );
}
