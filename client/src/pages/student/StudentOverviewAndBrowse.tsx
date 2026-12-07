import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  FilePlus2,
  FileSearch,
  Filter,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Button, Card, EmptyState, SkeletonCard, StatusBadge } from '../../components/ui/DesignSystem';
import { api, reportImageUrl } from '../../services/api';
import { ITEM_CATEGORIES, LocationItem, MatchItem, ReportItem } from '../../types';

function formatLocation(loc: LocationItem | string | undefined): string {
  if (!loc || typeof loc === 'string') return 'Campus Location';
  return `${loc.building}${loc.area ? ` · ${loc.area}` : ''}`;
}

export function ReportCard({ report }: { report: ReportItem }) {
  const thumb = report.images?.[0] ? reportImageUrl(report.images[0].storagePath) : null;
  return (
    <Link to={`/app/reports/${report._id}`} className="group block">
      <Card className="overflow-hidden hover:border-teal-400 transition-all h-full flex flex-col">
        {thumb ? (
          <div className="h-40 bg-slate-100 overflow-hidden">
            <img
              src={thumb}
              alt={report.item.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </div>
        ) : (
          <div className="h-28 bg-gradient-to-br from-navy-900 to-navy-800 px-5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
              {report.item.category.replace(/_/g, ' ')}
            </span>
            <StatusBadge status={report.type} />
          </div>
        )}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={report.type} />
              <StatusBadge status={report.status} />
            </div>
            <h3 className="mt-3 text-base font-bold text-navy-900 group-hover:text-teal-700 transition-colors line-clamp-1">
              {report.item.name}
            </h3>
            <p className="mt-1 text-xs text-slate-600 line-clamp-2">{report.item.description}</p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-teal-600" />
              {formatLocation(report.locationId as LocationItem)}
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              {new Date(report.eventDate).toLocaleDateString()}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function StudentDashboardPage() {
  const { data: myReportsRes, isLoading: repLoading } = useQuery({
    queryKey: ['my-reports-summary'],
    queryFn: () => api.listReports({ mine: true, limit: 6 })
  });
  const { data: matchesRes } = useQuery({
    queryKey: ['my-matches-summary'],
    queryFn: () => api.listMatches({ mine: 'true' })
  });
  const { data: claimsRes } = useQuery({
    queryKey: ['my-claims-summary'],
    queryFn: () => api.listMyClaims()
  });

  const myReports: ReportItem[] = myReportsRes?.data?.reports || [];
  const matches: MatchItem[] = matchesRes?.data?.matches || [];
  const claims = claimsRes?.data?.claims || [];
  const activeMatches = matches.filter((m) => m.status === 'SUGGESTED');

  return (
    <DashboardLayout title="Campus Dashboard">
      <div className="space-y-8">
        {/* Quick Actions Banner */}
        <div className="rounded-3xl bg-navy-900 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-extrabold">Lost or found something on campus?</h2>
            <p className="text-sm text-slate-300 mt-1">
              File a structured report and let FindIt’s weighted matching engine search your college automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/app/reports/lost" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold">
              <FilePlus2 className="w-4 h-4" /> Report Lost
            </Link>
            <Link to="/app/reports/found" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 text-sm font-bold">
              <PlusCircle className="w-4 h-4" /> Report Found
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'My Reports', value: myReports.length, icon: FileSearch, to: '/app/my-reports' },
            { label: 'Smart Matches', value: activeMatches.length, icon: Sparkles, to: '/app/matches' },
            { label: 'My Claims', value: claims.length, icon: ShieldCheck, to: '/app/claims' },
            {
              label: 'Returned Items',
              value: myReports.filter((r) => r.status === 'RETURNED').length,
              icon: PlusCircle,
              to: '/app/my-reports'
            }
          ].map((stat) => (
            <Link key={stat.label} to={stat.to}>
              <Card className="p-5 hover:border-teal-400 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
                  <stat.icon className="w-4 h-4 text-teal-600" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-navy-900">{stat.value}</p>
              </Card>
            </Link>
          ))}
        </div>

        {/* Top Match Suggestions */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Top Smart Match Suggestions</h2>
            <Link to="/app/matches" className="text-xs font-semibold text-teal-700 hover:underline inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {activeMatches.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="w-6 h-6" />}
              title="No active match suggestions yet"
              description="Once an opposite-type report in your college scores 60% or higher against yours, it will appear here with a full score breakdown."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeMatches.slice(0, 4).map((m) => (
                <Link key={m._id} to={`/app/matches/${m._id}`}>
                  <Card className="p-5 hover:border-teal-400 transition-all space-y-3">
                    <div className="flex items-center justify-between">
                      <StatusBadge status={m.classification} label={`${m.score}% ${m.classification} MATCH`} />
                      <StatusBadge status={m.status} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                        <span className="text-[10px] font-bold uppercase text-rose-700">Lost</span>
                        <p className="font-bold text-navy-900 mt-0.5 line-clamp-1">{m.lostReportId?.item?.name}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-100">
                        <span className="text-[10px] font-bold uppercase text-teal-700">Found</span>
                        <p className="font-bold text-navy-900 mt-0.5 line-clamp-1">{m.foundReportId?.item?.name}</p>
                      </div>
                    </div>
                    <p className="text-xs text-teal-700 font-semibold inline-flex items-center gap-1">
                      Inspect score breakdown &amp; claim <ArrowRight className="w-3.5 h-3.5" />
                    </p>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent Reports */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">My Recent Reports</h2>
            <Link to="/app/browse" className="text-xs font-semibold text-teal-700 hover:underline">
              Browse all campus items
            </Link>
          </div>
          {repLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : myReports.length === 0 ? (
            <EmptyState
              icon={<FileSearch className="w-6 h-6" />}
              title="You haven’t submitted any reports yet"
              description="Report a lost or found item on your campus to start automatic matching."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {myReports.slice(0, 6).map((r) => <ReportCard key={r._id} report={r} />)}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}

export function BrowseItemsPage() {
  const [filters, setFilters] = useState({
    q: '',
    type: 'ALL',
    category: 'ALL',
    colour: '',
    locationId: '',
    dateFrom: '',
    dateTo: '',
    sort: 'newest',
    page: 1
  });
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const { data: locRes } = useQuery({
    queryKey: ['locations'],
    queryFn: () => api.getLocations()
  });
  const { data: repRes, isLoading } = useQuery({
    queryKey: ['browse-reports', filters],
    queryFn: () => api.listReports({ ...filters, limit: 12 })
  });

  const locations: LocationItem[] = locRes?.data?.locations || [];
  const reports: ReportItem[] = repRes?.data?.reports || [];
  const meta = repRes?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <DashboardLayout title="Browse Campus Items">
      <div className="space-y-6">
        <Card className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
                placeholder="Search item name, brand, description, or tag..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-teal-500 outline-none"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowMobileFilters((v) => !v)}
              className="sm:hidden"
            >
              <Filter className="w-4 h-4" /> Filters
            </Button>
          </div>

          <div className={`${showMobileFilters ? 'grid' : 'hidden sm:grid'} grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3`}>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="ALL">All Types</option>
              <option value="LOST">Lost Only</option>
              <option value="FOUND">Found Only</option>
            </select>

            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="ALL">All Categories</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>

            <select
              value={filters.locationId}
              onChange={(e) => setFilters({ ...filters, locationId: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="">All Locations</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.building}{l.area ? ` - ${l.area}` : ''}
                </option>
              ))}
            </select>

            <input
              value={filters.colour}
              onChange={(e) => setFilters({ ...filters, colour: e.target.value, page: 1 })}
              placeholder="Colour (e.g. BLACK)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />

            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              aria-label="From date"
            />

            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="event_desc">Event Date (Recent)</option>
              <option value="event_asc">Event Date (Earliest)</option>
            </select>
          </div>
        </Card>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Showing {reports.length} of {meta.total} campus reports</span>
          {(filters.q || filters.type !== 'ALL' || filters.category !== 'ALL' || filters.locationId || filters.colour) && (
            <button
              type="button"
              onClick={() =>
                setFilters({ q: '', type: 'ALL', category: 'ALL', colour: '', locationId: '', dateFrom: '', dateTo: '', sort: 'newest', page: 1 })
              }
              className="font-semibold text-teal-700 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="w-6 h-6" />}
            title="No matching campus items found"
            description="Try broadening your keyword, category, or date filters."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reports.map((r) => <ReportCard key={r._id} report={r} />)}
          </div>
        )}

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page <= 1}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            >
              Previous
            </Button>
            <span className="text-xs font-semibold text-slate-600">
              Page {meta.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={filters.page >= meta.totalPages}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export function MyReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-reports-all'],
    queryFn: () => api.listReports({ mine: true, limit: 50 })
  });
  const reports: ReportItem[] = data?.data?.reports || [];

  return (
    <DashboardLayout title="My Reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Manage all lost and found reports you have submitted.</p>
          <div className="flex gap-2">
            <Link to="/app/reports/lost"><Button size="sm" variant="danger">Report Lost</Button></Link>
            <Link to="/app/reports/found"><Button size="sm" variant="secondary">Report Found</Button></Link>
          </div>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">{[1, 2, 3].map((i) => <SkeletonCard key={i} />)}</div>
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FilePlus2 className="w-6 h-6" />}
            title="No reports submitted yet"
            description="Submit a lost or found report to see it listed here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reports.map((r) => <ReportCard key={r._id} report={r} />)}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
