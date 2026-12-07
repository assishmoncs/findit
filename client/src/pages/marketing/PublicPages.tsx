import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, Lock, MapPin, Shield } from 'lucide-react';
import { MarketingLayout } from '../../layouts/MarketingLayout';
import { SEOHead } from '../../components/ui/SEOHead';
import { api } from '../../services/api';
import { CollegeSummary } from '../../types';

export function AboutPage() {
  return (
    <MarketingLayout>
      <SEOHead
        title="About FindIt – Multi-College Lost & Found Platform"
        description="Learn how FindIt combines multi-tenant MongoDB architecture, explainable item matching, and Docker deployment."
        canonicalPath="/about"
      />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">About FindIt</p>
        <h1 className="text-4xl font-extrabold text-navy-900">One platform. Multiple colleges. Lost things found.</h1>
        <p className="text-slate-600 leading-relaxed">
          FindIt was architected as a production-grade multi-tenant web platform demonstrating
          practical NoSQL document modelling, compound indexing, aggregation pipelines, strict
          tenant isolation, and deterministic weighted matching without external cloud dependencies.
        </p>
        <p className="text-slate-600 leading-relaxed">
          Every participating college operates inside a logically isolated environment backed by
          shared MongoDB collections, authenticated JWT tenant verification, local persistent photo
          storage, and an auditable ownership claim workflow.
        </p>
      </section>
    </MarketingLayout>
  );
}

export function HowItWorksPage() {
  return (
    <MarketingLayout>
      <SEOHead
        title="How It Works – FindIt Smart Matching & Verification"
        description="Step-by-step overview of reporting, weighted matching, ownership verification, and item handover on FindIt."
        canonicalPath="/how-it-works"
      />
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">Workflow</p>
          <h1 className="mt-2 text-4xl font-extrabold text-navy-900">How FindIt Works</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { title: '1. Structured Reporting', desc: 'Students and security desks log LOST or FOUND reports with category, colour, brand, hierarchical location, date, photos, and hidden private verification notes.' },
            { title: '2. Automated Weighted Matching', desc: 'Within milliseconds of submission, FindIt compares opposite-type OPEN reports inside the same college using a normalized 100-point scoring engine.' },
            { title: '3. Private Proof Claims', desc: 'When a student spots their belonging in their top 5 matches, they submit private proof. College Admins compare it side-by-side against hidden verification clues.' },
            { title: '4. Atomic Handover & Analytics', desc: 'Approving a claim atomically reserves the found report. Confirming physical handover marks both reports RETURNED and updates campus recovery analytics.' }
          ].map((item) => (
            <div key={item.title} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
              <h2 className="text-lg font-bold text-navy-900">{item.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}

export function FeaturesPage() {
  return (
    <MarketingLayout>
      <SEOHead
        title="Platform Features – FindIt"
        description="Explore FindIt’s multi-tenant isolation, weighted matching engine, atomic claims, and MongoDB analytics."
        canonicalPath="/features"
      />
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">Capabilities</p>
          <h1 className="mt-2 text-4xl font-extrabold text-navy-900">Platform Features</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            'Shared-collection tenantId isolation',
            'Separate Platform Admin authentication scope',
            'Explainable 6-factor matching score breakdown',
            'Magic-byte validated local image uploads',
            'Hierarchical campus → building → area locations',
            'Atomic claim reservation & handover guards',
            'MongoDB aggregation analytics & charts',
            'In-app notifications & audit trail',
            'One-command Docker Compose deployment'
          ].map((feat) => (
            <div key={feat} className="bg-white p-5 rounded-2xl border border-slate-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
              <span className="text-sm font-semibold text-navy-900">{feat}</span>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}

export function ForCollegesPage() {
  return (
    <MarketingLayout>
      <SEOHead
        title="FindIt for Colleges – Institutional Onboarding"
        description="Deploy a dedicated, isolated lost-and-found workspace for your university campus with FindIt."
        canonicalPath="/for-colleges"
      />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">For Institutions</p>
          <h1 className="mt-2 text-4xl font-extrabold text-navy-900">
            Dedicated Lost &amp; Found Governance for Every College
          </h1>
          <p className="mt-4 text-slate-600 leading-relaxed">
            Platform Administrators can onboard a new college in under a minute by creating its
            unique slug, registration code, optional email domain policy, and initial College
            Administrator account.
          </p>
        </div>
        <div className="bg-white p-8 rounded-2xl border border-slate-200 space-y-4">
          <h2 className="text-xl font-bold text-navy-900">What each College Administrator gets</h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-center gap-2"><Shield className="w-4 h-4 text-teal-600" /> Full control over campus buildings, labs, and areas</li>
            <li className="flex items-center gap-2"><Lock className="w-4 h-4 text-teal-600" /> Side-by-side private verification review for every ownership claim</li>
            <li className="flex items-center gap-2"><Building2 className="w-4 h-4 text-teal-600" /> Security-desk found report entry &amp; student account moderation</li>
          </ul>
          <div className="pt-4">
            <Link
              to="/colleges"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800"
            >
              Try a Demo Campus <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  );
}

export function PrivacyPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Privacy & Data Isolation – FindIt" description="FindIt privacy and tenant isolation standards." canonicalPath="/privacy" />
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-4">
        <h1 className="text-3xl font-extrabold text-navy-900">Privacy &amp; Data Isolation Policy</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          FindIt isolates every college’s records using backend-verified tenant identifiers. Private
          item verification details and ownership claim proofs are never returned by public
          endpoints, never exposed to other students, and never written to audit logs. Authenticated
          dashboards carry strict <code>noindex, nofollow</code> directives.
        </p>
      </section>
    </MarketingLayout>
  );
}

export function TermsPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Terms of Use – FindIt" description="FindIt campus lost-and-found terms of use." canonicalPath="/terms" />
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-4">
        <h1 className="text-3xl font-extrabold text-navy-900">Terms of Use</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Users agree to submit accurate lost and found reports and genuine ownership claims.
          Automated match scores are recommendations only and do not establish legal ownership;
          final verification and physical handover are performed by authorized College
          Administrators.
        </p>
      </section>
    </MarketingLayout>
  );
}

export function PublicCollegePage() {
  const { collegeSlug } = useParams();
  const [college, setCollege] = useState<CollegeSummary | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!collegeSlug) return;
    api
      .getPublicCollege(collegeSlug)
      .then((res) => setCollege(res.data.college))
      .catch(() => setError(true));
  }, [collegeSlug]);

  if (error) {
    return (
      <MarketingLayout>
        <div className="max-w-xl mx-auto py-24 px-4 text-center">
          <h1 className="text-2xl font-bold text-navy-900">College environment not found</h1>
          <p className="text-sm text-slate-600 mt-2">This campus workspace may be inactive or misspelled.</p>
          <Link to="/colleges" className="inline-block mt-6 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold">
            Browse Active Campuses
          </Link>
        </div>
      </MarketingLayout>
    );
  }

  return (
    <MarketingLayout>
      <SEOHead
        title={college ? `${college.name} – FindIt Campus Portal` : 'Campus Portal – FindIt'}
        description={`Access the isolated FindIt Lost & Found environment for ${college?.name || 'your college'}.`}
        canonicalPath={`/c/${collegeSlug}`}
      />
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        {!college ? (
          <div className="h-56 bg-white rounded-3xl border border-slate-200 animate-pulse" />
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-8 sm:p-12 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-navy-900 text-teal-400 flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{college.name}</h1>
                  {college.campusInfo?.city && (
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-4 h-4" /> {college.campusInfo.city}, {college.campusInfo.state}
                    </p>
                  )}
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-mono font-bold">
                Code: {college.collegeCode}
              </span>
            </div>
            {college.campusInfo?.description && (
              <p className="text-slate-600 text-sm leading-relaxed">{college.campusInfo.description}</p>
            )}
            {college.campusInfo?.lostAndFoundDesk && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                <span className="font-semibold text-navy-900">Physical Lost &amp; Found Desk:</span>{' '}
                <span className="text-slate-600">{college.campusInfo.lostAndFoundDesk}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to={`/c/${college.slug}/login`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white font-semibold text-sm hover:bg-navy-800"
              >
                Sign In to Campus <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={`/c/${college.slug}/register`}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50"
              >
                Student Registration
              </Link>
            </div>
          </div>
        )}
      </section>
    </MarketingLayout>
  );
}

export function NotFoundPage() {
  return (
    <MarketingLayout>
      <SEOHead title="Page Not Found (404) – FindIt" description="The requested page could not be found." noIndex />
      <div className="max-w-xl mx-auto py-28 px-4 text-center space-y-4">
        <p className="text-sm font-bold text-teal-700">404</p>
        <h1 className="text-3xl font-extrabold text-navy-900">We couldn’t find that page</h1>
        <p className="text-sm text-slate-600">Even FindIt couldn’t locate this URL. Let’s get you back to safety.</p>
        <Link to="/" className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold">
          Back to Home
        </Link>
      </div>
    </MarketingLayout>
  );
}
