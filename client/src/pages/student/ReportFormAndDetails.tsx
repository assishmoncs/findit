import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  ImagePlus,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, StatusBadge } from '../../components/ui/DesignSystem';
import { api, ApiError, reportImageUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ITEM_CATEGORIES, LocationItem, MatchItem, ReportItem } from '../../types';

export function ReportFormPage({ reportType }: { reportType: 'LOST' | 'FOUND' }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: locRes } = useQuery({
    queryKey: ['locations'],
    queryFn: () => api.getLocations()
  });
  const locations: LocationItem[] = locRes?.data?.locations || [];

  const [form, setForm] = useState({
    name: '',
    category: 'ACCESSORIES',
    colour: '',
    brand: '',
    model: '',
    description: '',
    tags: '',
    locationId: '',
    eventDate: new Date().toISOString().slice(0, 10),
    privateVerification: '',
    onBehalfOfSecurity: false
  });
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.locationId) {
      notify('Please select a campus location', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createReport({
        type: reportType,
        item: {
          name: form.name,
          category: form.category,
          colour: form.colour || null,
          brand: form.brand || null,
          model: form.model || null,
          description: form.description,
          tags: form.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        },
        locationId: form.locationId,
        eventDate: new Date(form.eventDate).toISOString(),
        privateVerification: form.privateVerification
          ? { description: form.privateVerification }
          : undefined,
        onBehalfOfSecurity: form.onBehalfOfSecurity
      });

      const reportId = res.data.report._id;
      if (files.length > 0) {
        await api.uploadReportImages(reportId, files);
      }

      queryClient.invalidateQueries({ queryKey: ['my-reports-summary'] });
      queryClient.invalidateQueries({ queryKey: ['my-matches-summary'] });

      const matchesMsg =
        res.data.matchesGenerated > 0
          ? ` ${res.data.matchesGenerated} potential match(es) detected!`
          : '';
      notify(`Report submitted successfully.${matchesMsg}`, 'success');
      navigate(`/app/reports/${reportId}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Failed to submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title={reportType === 'LOST' ? 'Report Lost Item' : 'Report Found Item'}>
      <Card className="max-w-3xl mx-auto p-6 sm:p-8">
        <div className="mb-6">
          <StatusBadge status={reportType} />
          <h2 className="mt-2 text-2xl font-extrabold text-navy-900">
            {reportType === 'LOST' ? 'Describe what you lost' : 'Log an item you found'}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Structured attributes improve FindIt’s automated weighted matching accuracy within your college.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Black Leather Wallet, Silver Casio Calculator"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Campus Location *</label>
              <select
                required
                value={form.locationId}
                onChange={(e) => setForm({ ...form, locationId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
              >
                <option value="">Select building / area...</option>
                {locations.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.campusName} — {l.building}{l.area ? ` (${l.area})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Date {reportType === 'LOST' ? 'Lost' : 'Found'} *
              </label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Colour (Optional)</label>
              <input
                value={form.colour}
                onChange={(e) => setForm({ ...form, colour: e.target.value })}
                placeholder="e.g. BLACK, BLUE, SILVER"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Brand (Optional)</label>
              <input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Wildcraft, Sony, Casio"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Model (Optional)</label>
              <input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="e.g. fx-991EX, WF-C500"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Public Description *</label>
            <textarea
              required
              rows={3}
              minLength={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe general appearance and where on campus it was misplaced or found (avoid revealing secret proof here)."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Search Tags (comma-separated)</label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="wallet, leather, black, library"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Private verification field */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Lock className="w-3.5 h-3.5" /> Private Verification Clue (Hidden from Public)
            </label>
            <textarea
              rows={2}
              value={form.privateVerification}
              onChange={(e) => setForm({ ...form, privateVerification: e.target.value })}
              placeholder="e.g. Unique sticker under battery cover, engraving, contents inside pocket. Only visible to you and College Admins."
              className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-sm"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Photographs (JPEG, PNG, WebP — max 5 files, 5MB each)
            </label>
            <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-300 hover:border-teal-500 cursor-pointer bg-slate-50/50 transition-colors">
              <ImagePlus className="w-6 h-6 text-slate-400" />
              <span className="mt-2 text-xs font-semibold text-slate-700">
                {files.length > 0 ? `${files.length} image(s) selected` : 'Click to attach photographs'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))}
                className="hidden"
              />
            </label>
          </div>

          {user?.role === 'COLLEGE_ADMIN' && reportType === 'FOUND' && (
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.onBehalfOfSecurity}
                onChange={(e) => setForm({ ...form, onBehalfOfSecurity: e.target.checked })}
                className="rounded border-slate-300"
              />
              Record as submitted on behalf of Campus Security Desk
            </label>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} variant={reportType === 'LOST' ? 'primary' : 'secondary'}>
              {submitting ? 'Submitting & Matching...' : `Submit ${reportType === 'LOST' ? 'Lost' : 'Found'} Report`}
            </Button>
          </div>
        </form>
      </Card>
    </DashboardLayout>
  );
}

export function ReportDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const { data: repRes, isLoading } = useQuery({
    queryKey: ['report-detail', id],
    queryFn: () => api.getReport(id!),
    enabled: Boolean(id)
  });
  const { data: matchRes } = useQuery({
    queryKey: ['report-matches', id],
    queryFn: () => api.getReportMatches(id!),
    enabled: Boolean(id)
  });

  const [proof, setProof] = useState('');
  const [claiming, setClaiming] = useState(false);

  const report: ReportItem | undefined = repRes?.data?.report;
  const matches: MatchItem[] = matchRes?.data?.matches || [];

  if (isLoading || !report) {
    return (
      <DashboardLayout title="Report Details">
        <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </DashboardLayout>
    );
  }

  const reporterObj = report.reporterId as any;
  const isOwner = String(reporterObj?._id || reporterObj) === user?._id;
  const isAdmin = user?.role === 'COLLEGE_ADMIN';
  const loc = report.locationId as LocationItem;

  const handleDelete = async () => {
    if (!window.confirm('Soft-delete this report?')) return;
    try {
      await api.deleteReport(report._id);
      notify('Report deleted', 'success');
      navigate('/app/my-reports');
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Delete failed', 'error');
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    try {
      const res = await api.createClaim({
        foundReportId: report._id,
        proofDescription: proof
      });
      notify('Ownership claim submitted for administrator review!', 'success');
      navigate(`/app/claims/${res.data.claim._id}`);
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Claim failed', 'error');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <DashboardLayout title={report.item.name}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <StatusBadge status={report.type} />
                <StatusBadge status={report.status} />
                <span className="text-xs font-semibold text-slate-500">
                  {report.item.category.replace(/_/g, ' ')}
                </span>
              </div>
              {(isOwner || isAdmin) && report.status !== 'RETURNED' && (
                <Button variant="ghost" size="sm" onClick={handleDelete} className="text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" /> Delete
                </Button>
              )}
            </div>

            <h2 className="text-2xl font-extrabold text-navy-900">{report.item.name}</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{report.item.description}</p>

            {report.images?.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {report.images.map((img) => (
                  <img
                    key={img.storagePath}
                    src={reportImageUrl(img.storagePath)}
                    alt={img.originalName}
                    className="rounded-xl h-36 w-full object-cover border border-slate-200"
                  />
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 block">Location</span>
                <span className="font-semibold text-navy-900 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-600" />
                  {loc?.building}{loc?.area ? ` · ${loc.area}` : ''}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Event Date</span>
                <span className="font-semibold text-navy-900 flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-teal-600" />
                  {new Date(report.eventDate).toLocaleDateString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Colour</span>
                <span className="font-semibold text-navy-900 mt-0.5 block">{report.item.colour || 'Not specified'}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Brand / Model</span>
                <span className="font-semibold text-navy-900 mt-0.5 block">
                  {[report.item.brand, report.item.model].filter(Boolean).join(' ') || 'Not specified'}
                </span>
              </div>
            </div>

            {report.privateVerification?.description && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                <p className="font-bold text-amber-900 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" /> Private Verification Detail (Visible only to Reporter &amp; Admin)
                </p>
                <p className="text-amber-950">{report.privateVerification.description}</p>
              </div>
            )}
          </Card>

          {/* Direct Claim Form for Found OPEN Reports */}
          {report.type === 'FOUND' && report.status === 'OPEN' && !isOwner && (
            <Card className="p-6 space-y-4 border-teal-200">
              <div className="flex items-center gap-2 text-navy-900">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-bold">Is this your belonging? Submit an Ownership Claim</h3>
              </div>
              <form onSubmit={handleClaim} className="space-y-3">
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={proof}
                  onChange={(e) => setProof(e.target.value)}
                  placeholder="Provide private identifying details (e.g., contents inside, serial suffix, scratches, engravings) that only the real owner would know."
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
                <Button type="submit" disabled={claiming} variant="secondary">
                  {claiming ? 'Submitting Claim...' : 'Submit Ownership Claim'}
                </Button>
              </form>
            </Card>
          )}
        </div>

        {/* Right Sidebar: Top Smart Matches + Status History */}
        <div className="space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-navy-900">Smart Match Suggestions ({matches.length})</h3>
            </div>
            {matches.length === 0 ? (
              <p className="text-xs text-slate-500">No opposite-type reports scored 60% or higher yet.</p>
            ) : (
              <div className="space-y-3">
                {matches.map((m) => {
                  const other = report.type === 'LOST' ? m.foundReportId : m.lostReportId;
                  return (
                    <Link
                      key={m._id}
                      to={`/app/matches/${m._id}`}
                      className="block p-3.5 rounded-xl bg-slate-50 hover:bg-teal-50/50 border border-slate-200 hover:border-teal-300 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-navy-900 line-clamp-1">{other?.item?.name}</span>
                        <StatusBadge status={m.classification} label={`${m.score}%`} />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">Click to view weighted score breakdown</p>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-bold text-navy-900">Status Timeline</h3>
            <ol className="space-y-2.5 text-xs">
              {report.statusHistory.map((h, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-teal-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-navy-900">{h.status}</p>
                    {h.note && <p className="text-slate-600">{h.note}</p>}
                    <p className="text-[10px] text-slate-400">{new Date(h.changedAt).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
