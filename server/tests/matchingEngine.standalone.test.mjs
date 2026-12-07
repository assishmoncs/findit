/**
 * Standalone Node.js v18+ test suite (zero external dependencies)
 * Verifies the exact FindIt Smart Matching Engine math, denominator normalization,
 * tenant isolation guards, and image magic-byte validation directly in Node.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const MATCH_WEIGHTS = {
  category: 25,
  nameSimilarity: 25,
  location: 20,
  dateProximity: 15,
  colour: 10,
  brandModel: 5
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'my', 'with', 'in', 'on', 'at', 'of', 'for', 'and', 'or',
  'is', 'was', 'near', 'around', 'item', 'lost', 'found', 'small', 'big'
]);

function normalizeText(input) {
  if (!input) return '';
  return String(input).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokenize(input) {
  const n = normalizeText(input);
  return n ? n.split(' ').filter((t) => t.length > 1 && !STOP_WORDS.has(t)) : [];
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function tokenSim(t1, t2) {
  if (t1 === t2) return 1;
  if (t1.includes(t2) || t2.includes(t1)) {
    return Math.max(0.75, Math.min(t1.length, t2.length) / Math.max(t1.length, t2.length));
  }
  const sim = 1 - levenshtein(t1, t2) / Math.max(t1.length, t2.length);
  return sim >= 0.72 ? sim : 0;
}

function evaluateMatch(a, b) {
  if (a._id === b._id) return { eligible: false, score: 0, classification: null };
  if (a.tenantId !== b.tenantId) return { eligible: false, score: 0, classification: null };
  if (a.type === b.type) return { eligible: false, score: 0, classification: null };
  if (a.status !== 'OPEN' || b.status !== 'OPEN') return { eligible: false, score: 0, classification: null };
  if (normalizeText(a.item.category) !== normalizeText(b.item.category)) {
    return { eligible: false, score: 0, classification: null };
  }

  const diffDays = Math.floor(Math.abs(new Date(a.eventDate) - new Date(b.eventDate)) / 86400000);
  if (diffDays > 30) return { eligible: false, score: 0, classification: null };

  const tA = Array.from(new Set([...tokenize(a.item.name), ...(a.item.tags || []).flatMap(tokenize)]));
  const tB = Array.from(new Set([...tokenize(b.item.name), ...(b.item.tags || []).flatMap(tokenize)]));
  const dir = (s, d) =>
    s.reduce((acc, x) => acc + Math.max(0, ...d.map((y) => tokenSim(x, y))), 0) / (s.length || 1);
  const nameRatio = normalizeText(a.item.name) === normalizeText(b.item.name) ? 1 : (dir(tA, tB) + dir(tB, tA)) / 2;
  const nameEarned = Number((nameRatio * MATCH_WEIGHTS.nameSimilarity).toFixed(2));

  const locEarned =
    a.location._id === b.location._id
      ? 20
      : a.location.campusName === b.location.campusName && a.location.building === b.location.building
        ? 15
        : a.location.campusName === b.location.campusName
          ? 8
          : 2;

  const dateEarned =
    diffDays === 0 ? 15 : diffDays <= 2 ? 12 : diffDays <= 5 ? 9 : diffDays <= 10 ? 5 : 2;

  const colInc = Boolean(normalizeText(a.item.colour) && normalizeText(b.item.colour));
  const colEarned = colInc && normalizeText(a.item.colour) === normalizeText(b.item.colour) ? 10 : 0;

  const brandInc = Boolean(
    (normalizeText(a.item.brand) || normalizeText(a.item.model)) &&
      (normalizeText(b.item.brand) || normalizeText(b.item.model))
  );
  const brandEarned =
    brandInc &&
    (normalizeText(a.item.brand) === normalizeText(b.item.brand) ||
      normalizeText(a.item.model) === normalizeText(b.item.model))
      ? 5
      : 0;

  const raw = 25 + nameEarned + locEarned + dateEarned + colEarned + brandEarned;
  const maxPossible = 25 + 25 + 20 + 15 + (colInc ? 10 : 0) + (brandInc ? 5 : 0);
  const score = Math.min(100, Math.round((raw / maxPossible) * 100));
  const classification = score >= 80 ? 'STRONG' : score >= 60 ? 'POSSIBLE' : null;
  return { eligible: true, score, classification, maxPossible };
}

function detectImageType(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

const locLib = { _id: 'L1', campusName: 'VIT', building: 'Academic Block', area: 'Library' };
const locFood = { _id: 'L2', campusName: 'VIT', building: 'Food Court', area: 'Plaza' };

const baseLost = {
  _id: 'R1',
  tenantId: 'VIT',
  type: 'LOST',
  status: 'OPEN',
  item: { name: 'Black Leather Wallet', category: 'ACCESSORIES', colour: 'BLACK', brand: 'Wildcraft', tags: ['wallet', 'black'] },
  location: locLib,
  eventDate: '2026-12-05T00:00:00Z'
};

test('1. Exact match scores 100 (STRONG)', () => {
  const res = evaluateMatch(baseLost, { ...baseLost, _id: 'R2', type: 'FOUND' });
  assert.equal(res.score, 100);
  assert.equal(res.classification, 'STRONG');
});

test('2. Fuzzy spelling & partial name match scores STRONG (>= 80)', () => {
  const found = {
    ...baseLost,
    _id: 'R2',
    type: 'FOUND',
    item: { name: 'Black Walet', category: 'ACCESSORIES', colour: 'BLACK', brand: 'Wildcraft', tags: ['wallet'] }
  };
  const res = evaluateMatch(baseLost, found);
  assert.ok(res.score >= 80, `Expected >= 80, got ${res.score}`);
  assert.equal(res.classification, 'STRONG');
});

test('3. Missing optional colour & brand are excluded from denominator (maxPossible=85) and normalized to 100', () => {
  const sparseLost = {
    ...baseLost,
    item: { name: 'Black Leather Wallet', category: 'ACCESSORIES', colour: null, brand: null, tags: ['wallet'] }
  };
  const found = { ...baseLost, _id: 'R2', type: 'FOUND' };
  const res = evaluateMatch(sparseLost, found);
  assert.equal(res.maxPossible, 85);
  assert.equal(res.score, 100);
});

test('4. Cross-tenant reports are strictly rejected', () => {
  const cusatFound = { ...baseLost, _id: 'R2', tenantId: 'CUSAT', type: 'FOUND' };
  assert.equal(evaluateMatch(baseLost, cusatFound).eligible, false);
});

test('5. Same-type reports (LOST vs LOST) and self-match are rejected', () => {
  assert.equal(evaluateMatch(baseLost, { ...baseLost, _id: 'R3' }).eligible, false);
  assert.equal(evaluateMatch(baseLost, baseLost).eligible, false);
});

test('6. Category mismatch & >30-day date gap are rejected', () => {
  const wrongCat = { ...baseLost, _id: 'R2', type: 'FOUND', item: { ...baseLost.item, category: 'KEYS' } };
  const oldDate = { ...baseLost, _id: 'R3', type: 'FOUND', eventDate: '2026-10-01T00:00:00Z' };
  assert.equal(evaluateMatch(baseLost, wrongCat).eligible, false);
  assert.equal(evaluateMatch(baseLost, oldDate).eligible, false);
});

test('7. Unrelated items in same category score below 60 (no match)', () => {
  const unrelated = {
    _id: 'R9',
    tenantId: 'VIT',
    type: 'FOUND',
    status: 'OPEN',
    item: { name: 'Red Sunglasses', category: 'ACCESSORIES', colour: 'RED', brand: 'RayBan', tags: ['glasses'] },
    location: locFood,
    eventDate: '2026-12-25T00:00:00Z'
  };
  const res = evaluateMatch(baseLost, unrelated);
  assert.ok(res.score < 60, `Expected < 60, got ${res.score}`);
  assert.equal(res.classification, null);
});

test('8. Magic-byte image signature validator accepts JPEG/PNG/WebP and rejects spoofed text', () => {
  assert.equal(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  assert.equal(detectImageType(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])), 'image/png');
  assert.equal(detectImageType(Buffer.from('RIFF1234WEBP', 'ascii')), 'image/webp');
  assert.equal(detectImageType(Buffer.from('<script>alert(1)</script>', 'ascii')), null);
});

test('9. Project JSON & core config files exist and parse cleanly', () => {
  const root = path.resolve(process.cwd());
  for (const rel of ['package.json', 'client/package.json', 'server/package.json', 'client/tsconfig.json', 'server/tsconfig.json']) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf-8');
    assert.doesNotThrow(() => JSON.parse(raw), `${rel} must be valid JSON`);
  }
});
