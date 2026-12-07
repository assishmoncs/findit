import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileSearch,
  Layers,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  BarChart3
} from 'lucide-react';
import { MarketingLayout } from '../../layouts/MarketingLayout';
import { SEOHead } from '../../components/ui/SEOHead';

gsap.registerPlugin(ScrollTrigger);

const CampusMatchScene = React.lazy(() => import('../../components/three/CampusMatchScene'));

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
  } catch {
    return false;
  }
}

const FAQS = [
  {
    q: 'Can students from one college see reports from another college?',
    a: 'No. Every college-owned document in MongoDB is tagged with a verified tenantId enforced by backend middleware. Even if a client modifies request parameters, cross-tenant access is blocked.'
  },
  {
    q: 'How does the Smart Matching Engine score potential matches?',
    a: 'FindIt evaluates opposite-type OPEN reports within the same college across six weighted criteria: Category (25), Name & Keywords (25), Campus Location (20), Date Proximity (15), Colour (10), and Brand/Model (5). Missing optional fields are excluded from the denominator rather than penalized as mismatches.'
  },
  {
    q: 'Does a high match score automatically hand over the item?',
    a: 'Never. Matching only recommends candidates. Claimants must submit private ownership proof, which a College Administrator verifies against private report details before reserving and confirming physical handover.'
  },
  {
    q: 'Does FindIt require cloud storage or external AI APIs?',
    a: 'No. FindIt runs completely locally via Docker Compose using MongoDB, Express, Nginx, a deterministic weighted matching engine, and persistent Docker volumes for uploaded photos.'
  }
];

export function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [canRender3D, setCanRender3D] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);
    setCanRender3D(!reducedMotion && supportsWebGL());

    if (reducedMotion) return;

    // Lenis smooth scroll exclusively for marketing landing page, synced with GSAP ScrollTrigger
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true
    });

    lenis.on('scroll', ScrollTrigger.update);
    const rafCallback = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(rafCallback);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.from('.hero-animate', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out'
      });

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
        gsap.from(section, {
          y: 32,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            once: true
          }
        });
      });

      gsap.utils.toArray<HTMLElement>('.stagger-grid').forEach((grid) => {
        const cards = grid.querySelectorAll('.stagger-card');
        if (cards.length > 0) {
          gsap.from(cards, {
            y: 22,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: grid,
              start: 'top 85%',
              once: true
            }
          });
        }
      });
    }, containerRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(rafCallback);
      lenis.destroy();
    };
  }, []);

  return (
    <MarketingLayout>
      <SEOHead
        title="FindIt – Lost Something on Campus? FindIt."
        description="One platform connecting students, campuses and communities to reunite lost belongings with their owners through isolated multi-college workspaces and weighted smart matching."
        canonicalPath="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'FindIt',
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Web',
          description: 'Multi-College Smart Lost and Found Management Platform'
        }}
      />

      <div ref={containerRef}>
        {/* 1. HERO SECTION + 3D VISUALIZATION */}
        <section className="hero-gradient text-white relative overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 relative z-10">
              <div className="hero-animate inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-teal-300 text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                One platform. Multiple colleges. Lost things found.
              </div>
              <h1 className="hero-animate text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
                Lost Something on Campus?{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-sky-300">
                  FindIt.
                </span>
              </h1>
              <p className="hero-animate text-lg text-slate-300 max-w-xl leading-relaxed">
                One platform connecting students, campuses and communities to reunite lost
                belongings with their owners — with strict college-wise isolation, automated
                weighted matching, and verified claim handovers.
              </p>
              <div className="hero-animate flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/colleges"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-navy-950 font-bold text-sm shadow-lg shadow-teal-500/20 transition-all"
                >
                  Get Started <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition-all"
                >
                  Explore How It Works
                </a>
              </div>
              <div className="hero-animate flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-teal-400" /> Strict Tenant Isolation</span>
                <span className="flex items-center gap-1.5"><FileSearch className="w-4 h-4 text-teal-400" /> Explainable 100-pt Matching</span>
                <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-teal-400" /> Verified Handovers</span>
              </div>
            </div>

            {/* 3D Interactive Campus Matching Network */}
            <div className="lg:col-span-6 relative h-[360px] sm:h-[420px] lg:h-[460px] rounded-3xl bg-white/[0.04] border border-white/10 overflow-hidden">
              {canRender3D ? (
                <Suspense
                  fallback={
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                      Loading interactive campus network...
                    </div>
                  }
                >
                  <CampusMatchScene isMobile={isMobile} />
                </Suspense>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-20 h-20 rounded-2xl bg-teal-500/15 border border-teal-400/30 flex items-center justify-center mb-4">
                    <Layers className="w-10 h-10 text-teal-300" />
                  </div>
                  <p className="text-sm font-semibold text-white">Multi-Campus Matching Network</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    Isolated campus environments connecting lost &amp; found item reports through weighted scoring.
                  </p>
                </div>
              )}
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between px-4 py-2.5 rounded-xl bg-navy-950/75 backdrop-blur-md border border-white/10 text-xs">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-teal-300"><span className="w-2.5 h-2.5 rounded-full bg-teal-400" /> Campus Hubs</span>
                  <span className="flex items-center gap-1.5 text-rose-300"><span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Lost Reports</span>
                  <span className="flex items-center gap-1.5 text-sky-300"><span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Found Matches</span>
                </div>
                <span className="hidden sm:inline text-slate-400">Move cursor to orbit</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. PROBLEM STATEMENT */}
        <section className="reveal-section py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">The Campus Problem</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
                WhatsApp groups and physical notice boards lose more than they recover.
              </h2>
              <p className="mt-4 text-slate-600 text-base leading-relaxed">
                Across large campuses, misplaced wallets, ID cards, calculators, and keys are scattered
                across dozens of unsearchable chat threads and paper registers. Valuable items sit
                unclaimed in security offices while students have no structured way to prove ownership.
              </p>
            </div>
            <div className="stagger-grid mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Buried Chat Messages',
                  desc: 'Found-item posts disappear under hundreds of unrelated messages within hours, with zero category or location filtering.'
                },
                {
                  title: 'Zero Ownership Verification',
                  desc: 'Posting full item photos in public groups exposes identifying details, making fraudulent claims easy.'
                },
                {
                  title: 'No Audit Trail or Metrics',
                  desc: 'Campus security desks lack visibility into high-loss buildings, pending claims, or actual recovery rates.'
                }
              ].map((p) => (
                <div key={p.title} className="stagger-card p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <h3 className="text-lg font-bold text-navy-900">{p.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. HOW FINDIT WORKS */}
        <section id="how-it-works" className="reveal-section py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">How It Works</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-navy-900">
                From misplaced to reunited in four structured steps
              </h2>
            </div>
            <div className="stagger-grid mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: '01', title: 'Enter Your College', desc: 'Log in or register with your institution code to enter your college’s isolated workspace.' },
                { step: '02', title: 'File Lost or Found', desc: 'Add category, hierarchical campus location, date, photos, and private verification clues.' },
                { step: '03', title: 'Review Smart Matches', desc: 'FindIt automatically scores opposite-type reports and explains every point in the breakdown.' },
                { step: '04', title: 'Verify & Reclaim', desc: 'Submit private proof. Your College Admin verifies ownership, reserves the item, and confirms handover.' }
              ].map((s) => (
                <div key={s.step} className="stagger-card bg-white p-6 rounded-2xl border border-slate-200 shadow-soft">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-navy-900 text-teal-400 font-bold text-sm">
                    {s.step}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-navy-900">{s.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. LOST VS FOUND WORKFLOW */}
        <section className="reveal-section py-20 bg-white border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="p-8 rounded-3xl bg-rose-50/60 border border-rose-200/70">
              <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-bold">Lost Item Flow</span>
              <h3 className="mt-4 text-2xl font-bold text-navy-900">When you lose something</h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" /> Describe item attributes, building/area, and a private detail only you know.</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" /> Receive instant in-app alerts when a matching Found report scores 60% or higher.</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" /> Submit an ownership claim directly from the match breakdown and track approval status.</li>
              </ul>
            </div>
            <div className="p-8 rounded-3xl bg-teal-50/60 border border-teal-200/70">
              <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold">Found Item Flow</span>
              <h3 className="mt-4 text-2xl font-bold text-navy-900">When you find something</h3>
              <ul className="mt-5 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" /> Log the item (or turn it in to campus security who logs it on your behalf).</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" /> Keep unique identifying details hidden in the private verification field for reviewers.</li>
                <li className="flex items-start gap-2.5"><CheckCircle2 className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" /> Atomic state guards prevent double-handover once a verified owner is approved.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 5. SMART MATCHING EXPLANATION */}
        <section className="reveal-section py-20 bg-navy-950 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-400">Explainable Matching Engine</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                Transparent weighted scoring — zero black-box guesswork.
              </h2>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Every suggested match displays its exact point breakdown across six structured
                attributes. Optional fields missing from either report are excluded from the
                denominator and normalized to 100 so incomplete entries are never unfairly penalized.
              </p>
              <div className="flex flex-wrap gap-3 pt-2 text-xs">
                <span className="px-3 py-1.5 rounded-lg bg-teal-500/20 border border-teal-400/30 text-teal-300 font-semibold">80–100: Strong Match</span>
                <span className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/30 text-amber-300 font-semibold">60–79: Possible Match</span>
                <span className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/15 text-slate-300">&lt;60: Filtered Out</span>
              </div>
            </div>
            <div className="lg:col-span-6 bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
              {[
                { label: 'Category Match (Required)', pts: 25, pct: '100%' },
                { label: 'Item Name & Fuzzy Keyword Similarity', pts: 25, pct: '88%' },
                { label: 'Hierarchical Campus Location', pts: 20, pct: '100%' },
                { label: 'Date Proximity (30-Day Window)', pts: 15, pct: '100%' },
                { label: 'Normalized Colour (Optional)', pts: 10, pct: '100%' },
                { label: 'Brand / Model (Optional)', pts: 5, pct: '100%' }
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-200">{row.label}</span>
                    <span className="text-teal-300 font-bold">{row.pts} pts</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-teal-400 to-sky-400" style={{ width: row.pct }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. MULTI-COLLEGE PLATFORM */}
        <section className="reveal-section py-20 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">Multi-Tenant Architecture</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-navy-900">
                Explore pre-seeded demonstration campuses
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                Each demo tenant runs inside shared MongoDB collections with strict backend-enforced{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-200/80 text-xs">tenantId</code> isolation.
              </p>
            </div>
            <div className="stagger-grid mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'VIT Chennai', slug: 'vit-chennai', code: 'VITCHN2026', city: 'Chennai, Tamil Nadu' },
                { name: 'CUSAT', slug: 'cusat', code: 'CUSAT2026', city: 'Kochi, Kerala' },
                { name: 'Amrita University', slug: 'amrita-university', code: 'AMRITA2026', city: 'Coimbatore, Tamil Nadu' }
              ].map((c) => (
                <Link
                  key={c.slug}
                  to={`/c/${c.slug}`}
                  className="stagger-card group bg-white p-6 rounded-2xl border border-slate-200 hover:border-teal-400 shadow-soft transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-navy-900 text-teal-400 flex items-center justify-center">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                      Demo Tenant
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy-900 group-hover:text-teal-700 transition-colors">
                    {c.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {c.city}
                  </p>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-600">Code: {c.code}</span>
                    <span className="font-semibold text-teal-700 inline-flex items-center gap-1">
                      Enter Campus <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 7. PLATFORM FEATURES */}
        <section className="reveal-section py-20 bg-white border-y border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">Core Capabilities</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold text-navy-900">
                Engineered like a production SaaS platform
              </h2>
            </div>
            <div className="stagger-grid mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Lock, title: 'College-Wise Data Isolation', desc: 'Verified JWT tenant scoping ensures students and admins only query their own institution.' },
                { icon: MapPin, title: 'Hierarchical Campus Locations', desc: 'Model campuses, buildings, and specific rooms or labs for accurate proximity scoring.' },
                { icon: ShieldCheck, title: 'Private Verification Clues', desc: 'Sensitive identifying details are hidden from public views and revealed only to authorized reviewers.' },
                { icon: BarChart3, title: 'MongoDB Aggregation Analytics', desc: 'Live category distribution, hotspot locations, recovery rates, and 30-day trends.' },
                { icon: Clock, title: 'Atomic Claim Handovers', desc: 'Conditional MongoDB updates guarantee a found item can never be handed over twice.' },
                { icon: Layers, title: 'Self-Hosted Docker Stack', desc: 'Nginx, Express, MongoDB, and persistent upload volumes run locally with one command.' }
              ].map((f) => (
                <div key={f.title} className="stagger-card p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50">
                  <f.icon className="w-6 h-6 text-teal-600" />
                  <h3 className="mt-4 text-base font-bold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. SAMPLE / DEMO STATISTICS */}
        <section className="reveal-section py-16 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-navy-900 text-white p-8 sm:p-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-8">
                <h2 className="text-2xl font-bold">Seeded Demonstration Environment Snapshot</h2>
                <span className="text-xs px-3 py-1 rounded-full bg-white/10 text-teal-300 font-medium w-fit">
                  Sample / Demo Figures Only
                </span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { value: '3', label: 'Demo College Tenants' },
                  { value: '6', label: 'Weighted Matching Criteria' },
                  { value: '9', label: 'Indexed MongoDB Collections' },
                  { value: '100%', label: 'Local Docker Self-Hosted' }
                ].map((stat) => (
                  <div key={stat.label} className="p-5 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-3xl font-extrabold text-teal-300">{stat.value}</div>
                    <div className="mt-1 text-xs text-slate-300">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 9. BENEFITS FOR COLLEGES */}
        <section className="reveal-section py-16 bg-white border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-700">For Institutions</p>
              <h2 className="mt-2 text-3xl font-extrabold text-navy-900">
                Built for Campus Security Desks &amp; Student Affairs
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                Onboard your college in minutes without provisioning separate servers. College
                Administrators manage their own campus locations, moderate flagged reports, log
                items turned in to security, review ownership proofs, and track recovery analytics.
              </p>
              <div className="mt-6">
                <Link
                  to="/for-colleges"
                  className="inline-flex items-center gap-2 text-sm font-bold text-teal-700 hover:text-teal-800"
                >
                  Learn how college onboarding works <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                'Custom college code & domain policies',
                'Security-desk found item logging',
                'Role-based approval workflows',
                'Full governance audit trail'
              ].map((b) => (
                <div key={b} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
                  <span className="text-sm font-semibold text-navy-900">{b}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. FAQ */}
        <section className="reveal-section py-20 bg-slate-50 border-t border-slate-200/80">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-extrabold text-navy-900 text-center">Frequently Asked Questions</h2>
            <div className="mt-10 space-y-3">
              {FAQS.map((item, i) => (
                <div key={item.q} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-navy-900 text-sm sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 transition-transform ${openFaq === i ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 11. FINAL CALL TO ACTION */}
        <section className="py-20 bg-white border-t border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900">
              Ready to experience smart multi-college recovery?
            </h2>
            <p className="mt-4 text-slate-600 max-w-xl mx-auto">
              Choose one of the pre-seeded demo campuses to test reporting, explainable matching,
              claim verification, and analytics immediately.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/colleges"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-navy-900 text-white font-bold text-sm hover:bg-navy-800 shadow-sm"
              >
                Select Your College <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/platform-admin/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50"
              >
                Platform Admin Console
              </Link>
            </div>
          </div>
        </section>
      </div>
    </MarketingLayout>
  );
}
