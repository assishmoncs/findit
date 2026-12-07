import fs from 'fs';
import path from 'path';

/**
 * Post-build static prerendering script for public marketing routes.
 * Injects route-specific <title>, <meta description>, canonical URL, Open Graph tags,
 * JSON-LD structured data, and semantic fallback HTML into dist/<route>/index.html
 * so search crawlers receive meaningful HTML without executing JavaScript.
 */
const distDir = path.resolve(process.cwd(), 'dist');
const baseHtmlPath = path.join(distDir, 'index.html');
const siteUrl = (process.env.SITE_URL || 'http://localhost:8080').replace(/\/$/, '');

const PUBLIC_ROUTES = [
  {
    route: '/',
    title: 'FindIt – Lost Something on Campus? FindIt.',
    description:
      'One platform. Multiple colleges. Lost things found. Multi-tenant campus lost-and-found management with automated weighted matching and verified claims.',
    h1: 'Lost Something on Campus? FindIt.',
    summary:
      'One platform connecting students, campuses and communities to reunite lost belongings with their owners through isolated college workspaces and explainable smart matching.'
  },
  {
    route: '/how-it-works',
    title: 'How FindIt Works – Weighted Smart Matching & Verified Claims',
    description:
      'Learn how FindIt automatically compares lost and found campus reports using a transparent 100-point weighted algorithm and administrator-verified handovers.',
    h1: 'How FindIt Reunites Campus Belongings',
    summary:
      'Report lost or found items, receive explainable match scores across category, keywords, location, date, colour, and brand, and verify ownership safely.'
  },
  {
    route: '/features',
    title: 'Platform Features – FindIt Multi-College Lost & Found',
    description:
      'Explore FindIt features: strict multi-tenant college isolation, explainable smart matching, hierarchical campus locations, private verification proof, and MongoDB analytics.',
    h1: 'Built for Modern Multi-College Campuses',
    summary:
      'Strict tenant isolation, weighted explainable matching, atomic claim verification, persistent local photo storage, and live MongoDB aggregation analytics.'
  },
  {
    route: '/for-colleges',
    title: 'FindIt for Colleges – Replace Notice Boards & Chat Groups',
    description:
      'Give your university a dedicated, isolated lost-and-found workspace with custom campus locations, security desk logging, and recovery analytics.',
    h1: 'One Platform. Dedicated Isolation for Every College.',
    summary:
      'Onboard your institution in minutes with unique college codes, role-based administrators, and transparent audit trails.'
  },
  {
    route: '/about',
    title: 'About FindIt – Multi-Tenant NoSQL Campus Lost & Found Platform',
    description:
      'Discover the architecture and mission behind FindIt: a practical multi-tenant React, Express, MongoDB, and Docker platform for campus item recovery.',
    h1: 'About FindIt',
    summary:
      'Engineered to replace fragmented campus chat groups with an auditable, privacy-first lost-and-found ecosystem.'
  },
  {
    route: '/privacy',
    title: 'Privacy Policy – FindIt',
    description:
      'How FindIt protects private item verification details, claim proofs, and strict college-wise data isolation.',
    h1: 'Privacy & Data Isolation Policy',
    summary:
      'Private verification fields and claim proofs are never exposed publicly or indexed by search engines.'
  },
  {
    route: '/terms',
    title: 'Terms of Use – FindIt',
    description:
      'Platform usage guidelines for students, staff, and college administrators using FindIt.',
    h1: 'Terms of Use',
    summary:
      'Guidelines for truthful reporting, physical handover verification, and institutional governance on FindIt.'
  }
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

if (!fs.existsSync(baseHtmlPath)) {
  console.warn('[prerender] dist/index.html not found; skipping prerender.');
  process.exit(0);
}

const template = fs.readFileSync(baseHtmlPath, 'utf-8');

for (const page of PUBLIC_ROUTES) {
  const canonical = `${siteUrl}${page.route === '/' ? '/' : page.route}`;
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: canonical,
    isPartOf: {
      '@type': 'SoftwareApplication',
      name: 'FindIt',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Web'
    }
  });

  const headInject = `
    <link rel="canonical" href="${canonical}" />
    <meta property="og:url" content="${canonical}" />
    <script type="application/ld+json">${jsonLd}</script>
  `;

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${escapeHtml(page.description)}" />`
    )
    .replace('</head>', `${headInject}\n  </head>`)
    .replace(
      '<div id="root"></div>',
      `<div id="root"><main style="max-width:960px;margin:0 auto;padding:48px 24px;font-family:system-ui,sans-serif"><h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.summary)}</p></main></div>`
    );

  if (page.route === '/') {
    fs.writeFileSync(baseHtmlPath, html, 'utf-8');
  } else {
    const routeDir = path.join(distDir, page.route.replace(/^\//, ''));
    fs.mkdirSync(routeDir, { recursive: true });
    fs.writeFileSync(path.join(routeDir, 'index.html'), html, 'utf-8');
  }
}

console.log(`[prerender] Generated static SEO HTML for ${PUBLIC_ROUTES.length} public routes.`);
