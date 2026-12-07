import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Bell, CheckCheck, ShieldCheck, Sparkles, UserCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import {
  Button,
  Card,
  EmptyState,
  ScoreBreakdownCard,
  StatusBadge
} from '../../components/ui/DesignSystem';
import { api, ApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ClaimItem, MatchItem, NotificationItem } from '../../types';

export function MyMatchesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-matches'],
    queryFn: () => api.listMatches({ mine: 'true' })
  });
  const matches: MatchItem[] = data?.data?.matches || [];

  return (
    <DashboardLayout title="My Smart Matches">
      <div className="space-y-5">
        <p className="text-sm text-slate-600">
          Automated match suggestions scored across category, keywords, campus location, date proximity, colour, and brand.
        </p>
        {isLoading ? (
          <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        ) : matches.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="w-6 h-6" />}
            title="No match suggestions yet"
            description="When a matching lost or found report is filed in your college, you’ll be notified immediately."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {matches.map((m) => (
              <Link key={m._id} to={`/app/matches/${m._id}`}>
                <Card className="p-5 hover:border-teal-400 transition-all space-y-4">
                  <div className="flex items-center justify-between">
                    <StatusBadge status={m.classification} label={`${m.score}% ${m.classification} MATCH`} />
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                      <span className="text-[10px] font-bold uppercase text-rose-700">Lost Report</span>
                      <p className="font-bold text-navy-900 mt-0.5">{m.lostReportId?.item?.name}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-teal-50 border border-teal-100">
                      <span className="text-[10px] font-bold uppercase text-teal-700">Found Report</span>
                      <p className="font-bold text-navy-900 mt-0.5">{m.foundReportId?.item?.name}</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1">
                    View full breakdown <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function MatchDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [proof, setProof] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['match-detail', id],
    queryFn: () => api.getMatch(id!),
    enabled: Boolean(id)
  });
  const match: MatchItem | undefined = data?.data?.match;

  if (isLoading || !match) {
    return (
      <DashboardLayout title="Match Details">
        <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </DashboardLayout>
    );
  }

  const handleDismiss = async () => {
    try {
      await api.dismissMatch(match._id);
      queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      notify('Match dismissed', 'info');
      navigate('/app/matches');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to dismiss', 'error');
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.createClaim({
        matchId: match._id,
        lostReportId: match.lostReportId._id,
        foundReportId: match.foundReportId._id,
        proofDescription: proof
      });
      notify('Ownership claim submitted!', 'success');
      navigate(`/app/claims/${res.data.claim._id}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Claim submission failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title={`Match Analysis (${match.score}%)`}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={match.classification} label={`${match.score}% ${match.classification} MATCH`} />
              <StatusBadge status={match.status} />
            </div>
            <p className="text-xs text-slate-500">
              Reminder: Match scores are explainable recommendations and do not automatically establish ownership.
            </p>
            <ScoreBreakdownCard breakdown={match.scoreBreakdown} />
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-5 space-y-2 border-rose-200/80">
              <StatusBadge status="LOST" />
              <h3 className="font-bold text-navy-900">{match.lostReportId?.item?.name}</h3>
              <p className="text-xs text-slate-600">{match.lostReportId?.item?.description}</p>
              <Link to={`/app/reports/${match.lostReportId?._id}`} className="text-xs font-semibold text-teal-700 hover:underline inline-block pt-1">
                Open Lost Report →
              </Link>
            </Card>
            <Card className="p-5 space-y-2 border-teal-200/80">
              <StatusBadge status="FOUND" />
              <h3 className="font-bold text-navy-900">{match.foundReportId?.item?.name}</h3>
              <p className="text-xs text-slate-600">{match.foundReportId?.item?.description}</p>
              <Link to={`/app/reports/${match.foundReportId?._id}`} className="text-xs font-semibold text-teal-700 hover:underline inline-block pt-1">
                Open Found Report →
              </Link>
            </Card>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {match.status === 'SUGGESTED' && match.foundReportId?.status === 'OPEN' && (
            <Card className="p-6 space-y-4">
              <h3 className="text-base font-bold text-navy-900">Submit Ownership Claim</h3>
              <p className="text-xs text-slate-600">
                Describe private identifying marks or contents so your College Admin can verify ownership.
              </p>
              <form onSubmit={handleClaim} className="space-y-3">
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={proof}
                  onChange={(e) => setProof(e.target.value)}
                  placeholder="Enter unique proof of ownership..."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
                <div className="flex gap-2">
                  <Button type="submit" disabled={submitting} variant="secondary" className="flex-1">
                    {submitting ? 'Submitting...' : 'Submit Claim'}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDismiss}>
                    Not Mine
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function MyClaimsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-claims'],
    queryFn: () => api.listMyClaims()
  });
  const claims: ClaimItem[] = data?.data?.claims || [];

  return (
    <DashboardLayout title="My Claims">
      {isLoading ? (
        <div className="h-40 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No ownership claims submitted"
          description="Submit a claim from any Found report or Smart Match suggestion to track verification here."
        />
      ) : (
        <div className="space-y-4">
          {claims.map((c) => (
            <Link key={c._id} to={`/app/claims/${c._id}`} className="block">
              <Card className="p-5 hover:border-teal-400 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.status} />
                    <span className="text-xs text-slate-400">
                      Submitted {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2 font-bold text-navy-900">{c.foundReportId?.item?.name || 'Found Item'}</h3>
                  <p className="text-xs text-slate-600 line-clamp-1 mt-0.5">{c.proofDescription}</p>
                </div>
                <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1 shrink-0">
                  Track status <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function ClaimDetailsPage() {
  const { id } = useParams();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['claim-detail', id],
    queryFn: () => api.getClaim(id!),
    enabled: Boolean(id)
  });
  const claim: ClaimItem | undefined = data?.data?.claim;

  if (isLoading || !claim) {
    return (
      <DashboardLayout title="Claim Details">
        <div className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </DashboardLayout>
    );
  }

  const handleCancel = async () => {
    try {
      await api.cancelClaim(claim._id);
      queryClient.invalidateQueries({ queryKey: ['claim-detail', id] });
      notify('Claim cancelled', 'info');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Unable to cancel', 'error');
    }
  };

  return (
    <DashboardLayout title="Claim Tracking">
      <Card className="max-w-3xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <StatusBadge status={claim.status} />
            <h2 className="mt-2 text-2xl font-extrabold text-navy-900">
              {claim.foundReportId?.item?.name}
            </h2>
          </div>
          {['PENDING', 'UNDER_REVIEW'].includes(claim.status) && (
            <Button variant="outline" size="sm" onClick={handleCancel}>
              Cancel Claim
            </Button>
          )}
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <p className="text-xs font-bold text-slate-700">Your Ownership Proof</p>
          <p className="text-sm text-slate-800">{claim.proofDescription}</p>
        </div>

        {claim.reviewNotes && (
          <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200 space-y-1">
            <p className="text-xs font-bold text-teal-900">Administrator Review Note</p>
            <p className="text-sm text-teal-950">{claim.reviewNotes}</p>
          </div>
        )}

        {claim.handoverNotes && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
            <p className="text-xs font-bold text-emerald-900">Handover Confirmation</p>
            <p className="text-sm text-emerald-950">{claim.handoverNotes}</p>
          </div>
        )}
      </Card>
    </DashboardLayout>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.listNotifications()
  });
  const notifications: NotificationItem[] = data?.data?.notifications || [];

  const markRead = async (id: string) => {
    await api.markNotificationRead(id);
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications-badge'] });
  };

  const markAll = async () => {
    await api.markAllNotificationsRead();
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    queryClient.invalidateQueries({ queryKey: ['notifications-badge'] });
    notify('All notifications marked as read', 'success');
  };

  return (
    <DashboardLayout title="Notifications">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={markAll}>
            <CheckCheck className="w-4 h-4" /> Mark All Read
          </Button>
        </div>
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="w-6 h-6" />}
            title="You’re all caught up"
            description="Notifications for smart matches, claim decisions, and item handovers appear here."
          />
        ) : (
          notifications.map((n) => (
            <Card
              key={n._id}
              className={`p-5 flex items-start justify-between gap-4 ${n.isRead ? 'opacity-75' : 'border-teal-300 bg-teal-50/20'}`}
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-navy-900">{n.title}</p>
                <p className="text-xs text-slate-600">{n.message}</p>
                <p className="text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              {!n.isRead && (
                <Button size="sm" variant="ghost" onClick={() => markRead(n._id)}>
                  Mark read
                </Button>
              )}
            </Card>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function ProfilePage() {
  const { user, college, refreshAuth } = useAuth();
  const { notify } = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    campusIdNumber: user?.campusIdNumber || '',
    phone: user?.phone || ''
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile(form);
      await refreshAuth();
      notify('Profile updated successfully', 'success');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile">
      <Card className="max-w-2xl mx-auto p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-navy-900 text-teal-400 flex items-center justify-center">
            <UserCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-navy-900">{user?.name}</h2>
            <p className="text-xs text-slate-500">
              {user?.email} · {college?.name}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus ID Number</label>
              <input value={form.campusIdNumber} onChange={(e) => setForm({ ...form, campusIdNumber: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone (Optional)</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm" />
          </div>
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</Button>
        </form>
      </Card>
    </DashboardLayout>
  );
}
