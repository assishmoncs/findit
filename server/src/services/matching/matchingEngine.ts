import { IScoreBreakdown, MatchClassification } from '../../models/Match';

export interface MatchableLocation {
  _id: string;
  campusName: string;
  building: string;
  area?: string | null;
}

export interface MatchableReport {
  _id: string;
  tenantId: string;
  type: 'LOST' | 'FOUND';
  status: string;
  isDeleted?: boolean;
  item: {
    name: string;
    category: string;
    colour?: string | null;
    brand?: string | null;
    model?: string | null;
    description?: string | null;
    tags?: string[];
  };
  location: MatchableLocation;
  eventDate: Date | string;
}

export interface MatchEvaluationResult {
  eligible: boolean;
  rejectionReason?: string;
  score: number;
  classification: MatchClassification | null;
  breakdown?: IScoreBreakdown;
}

export const MATCH_WEIGHTS = {
  category: 25,
  nameSimilarity: 25,
  location: 20,
  dateProximity: 15,
  colour: 10,
  brandModel: 5
} as const;

export const MATCH_THRESHOLDS = {
  STRONG_MIN: 80,
  POSSIBLE_MIN: 60,
  MAX_DATE_WINDOW_DAYS: 30
} as const;

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'my', 'with', 'in', 'on', 'at', 'of', 'for', 'and', 'or',
  'is', 'was', 'near', 'around', 'item', 'lost', 'found', 'small', 'big'
]);

export function normalizeText(input?: string | null): string {
  if (!input) return '';
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(input?: string | null): string[] {
  const normalized = normalizeText(input);
  if (!normalized) return [];
  return normalized
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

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

function tokenSimilarity(t1: string, t2: string): number {
  if (t1 === t2) return 1;
  if (t1.includes(t2) || t2.includes(t1)) {
    const ratio = Math.min(t1.length, t2.length) / Math.max(t1.length, t2.length);
    return Math.max(0.75, ratio);
  }
  const maxLen = Math.max(t1.length, t2.length);
  if (maxLen === 0) return 0;
  const dist = levenshteinDistance(t1, t2);
  const sim = 1 - dist / maxLen;
  // Treat minor spelling variations (sim >= 0.72) as fuzzy matches
  return sim >= 0.72 ? sim : 0;
}

/**
 * Computes symmetric soft token similarity in [0, 1] combining item name, tags, and description keywords.
 */
export function computeNameKeywordSimilarity(
  a: MatchableReport['item'],
  b: MatchableReport['item']
): { ratio: number; matchedTokens: string[] } {
  const nameA = normalizeText(a.name);
  const nameB = normalizeText(b.name);
  if (nameA && nameB && nameA === nameB) {
    return { ratio: 1, matchedTokens: tokenize(a.name) };
  }

  const tokensA = Array.from(
    new Set([...tokenize(a.name), ...(a.tags || []).flatMap((t) => tokenize(t))])
  );
  const tokensB = Array.from(
    new Set([...tokenize(b.name), ...(b.tags || []).flatMap((t) => tokenize(t))])
  );

  // Also include description keywords at lower fallback weight if name/tags are sparse
  const descA = tokenize(a.description);
  const descB = tokenize(b.description);

  const primaryA = tokensA.length > 0 ? tokensA : descA;
  const primaryB = tokensB.length > 0 ? tokensB : descB;

  if (primaryA.length === 0 || primaryB.length === 0) {
    return { ratio: 0, matchedTokens: [] };
  }

  const matchedTokens = new Set<string>();

  const directionalScore = (src: string[], dst: string[]): number => {
    let total = 0;
    for (const s of src) {
      let best = 0;
      for (const d of dst) {
        const sim = tokenSimilarity(s, d);
        if (sim > best) best = sim;
      }
      if (best >= 0.72) matchedTokens.add(s);
      total += best;
    }
    return total / src.length;
  };

  // Weighted harmonic-style blend favouring coverage of shorter descriptive phrase
  const sAtoB = directionalScore(primaryA, primaryB);
  const sBtoA = directionalScore(primaryB, primaryA);
  const primaryScore = (sAtoB + sBtoA) / 2;

  // Small description overlap bonus (up to +0.10, capped at 1.0)
  let descBonus = 0;
  if (descA.length > 0 && descB.length > 0) {
    const descSetB = new Set(descB);
    const shared = descA.filter((t) => descSetB.has(t)).length;
    const union = new Set([...descA, ...descB]).size;
    if (union > 0) {
      descBonus = Math.min(0.1, (shared / union) * 0.25);
    }
  }

  const ratio = Math.min(1, Number((primaryScore + descBonus).toFixed(4)));
  return { ratio, matchedTokens: Array.from(matchedTokens) };
}

export function scoreLocation(
  locA: MatchableLocation,
  locB: MatchableLocation
): { earned: number; reason: string } {
  const campusA = normalizeText(locA.campusName);
  const campusB = normalizeText(locB.campusName);
  const bldgA = normalizeText(locA.building);
  const bldgB = normalizeText(locB.building);
  const areaA = normalizeText(locA.area);
  const areaB = normalizeText(locB.area);

  if (
    locA._id === locB._id ||
    (campusA === campusB && bldgA === bldgB && areaA && areaB && areaA === areaB)
  ) {
    return { earned: 20, reason: `Same area (${locA.building}${locA.area ? ` - ${locA.area}` : ''})` };
  }
  if (campusA === campusB && bldgA === bldgB) {
    return { earned: 15, reason: `Same building (${locA.building})` };
  }
  if (campusA === campusB) {
    return { earned: 8, reason: `Different buildings, same campus (${locA.campusName})` };
  }
  return { earned: 2, reason: 'Different campuses within the same college' };
}

export function scoreDateProximity(
  dateA: Date | string,
  dateB: Date | string
): { earned: number; diffDays: number; reason: string } {
  const tA = new Date(dateA).getTime();
  const tB = new Date(dateB).getTime();
  const diffDays = Math.floor(Math.abs(tA - tB) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return { earned: 15, diffDays, reason: 'Same day (0 days apart)' };
  if (diffDays <= 2) return { earned: 12, diffDays, reason: `${diffDays} day(s) apart` };
  if (diffDays <= 5) return { earned: 9, diffDays, reason: `${diffDays} days apart` };
  if (diffDays <= 10) return { earned: 5, diffDays, reason: `${diffDays} days apart` };
  if (diffDays <= 30) return { earned: 2, diffDays, reason: `${diffDays} days apart` };
  return { earned: 0, diffDays, reason: `More than 30 days apart (${diffDays} days)` };
}

/**
 * Evaluates a LOST and FOUND report pair and returns an explainable weighted score.
 */
export function evaluateMatchPair(
  reportA: MatchableReport,
  reportB: MatchableReport
): MatchEvaluationResult {
  if (String(reportA._id) === String(reportB._id)) {
    return { eligible: false, rejectionReason: 'Cannot match a report against itself', score: 0, classification: null };
  }
  if (String(reportA.tenantId) !== String(reportB.tenantId)) {
    return { eligible: false, rejectionReason: 'Cross-tenant matching is strictly prohibited', score: 0, classification: null };
  }
  if (reportA.type === reportB.type) {
    return { eligible: false, rejectionReason: 'Reports must be opposite types (LOST vs FOUND)', score: 0, classification: null };
  }
  if (reportA.status !== 'OPEN' || reportB.status !== 'OPEN' || reportA.isDeleted || reportB.isDeleted) {
    return { eligible: false, rejectionReason: 'Only active OPEN reports are eligible for matching', score: 0, classification: null };
  }

  // 1. Category (Weight 25) - required for candidate selection
  const catA = normalizeText(reportA.item.category);
  const catB = normalizeText(reportB.item.category);
  if (catA !== catB) {
    return { eligible: false, rejectionReason: 'Category mismatch', score: 0, classification: null };
  }

  // 2. Date proximity (Weight 15) - discard outside 30-day window
  const dateResult = scoreDateProximity(reportA.eventDate, reportB.eventDate);
  if (dateResult.diffDays > MATCH_THRESHOLDS.MAX_DATE_WINDOW_DAYS) {
    return { eligible: false, rejectionReason: 'Date difference exceeds 30-day window', score: 0, classification: null };
  }

  // 3. Name & keyword similarity (Weight 25)
  const nameSim = computeNameKeywordSimilarity(reportA.item, reportB.item);
  const nameEarned = Number((nameSim.ratio * MATCH_WEIGHTS.nameSimilarity).toFixed(2));

  // 4. Location (Weight 20)
  const locResult = scoreLocation(reportA.location, reportB.location);

  // 5. Colour (Weight 10) - optional; excluded from denominator if missing on either report
  const colA = normalizeText(reportA.item.colour);
  const colB = normalizeText(reportB.item.colour);
  const colourIncluded = Boolean(colA && colB);
  const colourEarned = colourIncluded && colA === colB ? MATCH_WEIGHTS.colour : 0;
  const colourReason = !colourIncluded
    ? 'Excluded from denominator (colour not provided on one or both reports)'
    : colourEarned > 0
      ? `Exact colour match (${colA.toUpperCase()})`
      : `Different colours (${colA.toUpperCase()} vs ${colB.toUpperCase()})`;

  // 6. Brand / Model (Weight 5) - optional; excluded from denominator if missing on either report
  const brandA = normalizeText(reportA.item.brand);
  const brandB = normalizeText(reportB.item.brand);
  const modelA = normalizeText(reportA.item.model);
  const modelB = normalizeText(reportB.item.model);
  const hasBrandModelA = Boolean(brandA || modelA);
  const hasBrandModelB = Boolean(brandB || modelB);
  const brandIncluded = hasBrandModelA && hasBrandModelB;

  let brandEarned = 0;
  let brandReason = 'Excluded from denominator (brand/model not provided on one or both reports)';
  if (brandIncluded) {
    const brandMatches = Boolean(brandA && brandB && tokenSimilarity(brandA, brandB) >= 0.8);
    const modelMatches = Boolean(modelA && modelB && tokenSimilarity(modelA, modelB) >= 0.8);
    if (brandMatches || modelMatches) {
      brandEarned = MATCH_WEIGHTS.brandModel;
      brandReason = brandMatches && modelMatches
        ? 'Matching brand and model'
        : brandMatches
          ? `Matching brand (${reportA.item.brand})`
          : `Matching model (${reportA.item.model})`;
    } else {
      brandReason = 'Brand/model did not match';
    }
  }

  const rawEarned = Number(
    (
      MATCH_WEIGHTS.category +
      nameEarned +
      locResult.earned +
      dateResult.earned +
      colourEarned +
      brandEarned
    ).toFixed(2)
  );

  const maxPossible =
    MATCH_WEIGHTS.category +
    MATCH_WEIGHTS.nameSimilarity +
    MATCH_WEIGHTS.location +
    MATCH_WEIGHTS.dateProximity +
    (colourIncluded ? MATCH_WEIGHTS.colour : 0) +
    (brandIncluded ? MATCH_WEIGHTS.brandModel : 0);

  const normalizedScore = Math.min(100, Math.round((rawEarned / maxPossible) * 100));

  let classification: MatchClassification | null = null;
  if (normalizedScore >= MATCH_THRESHOLDS.STRONG_MIN) {
    classification = 'STRONG';
  } else if (normalizedScore >= MATCH_THRESHOLDS.POSSIBLE_MIN) {
    classification = 'POSSIBLE';
  }

  const breakdown: IScoreBreakdown = {
    category: {
      earned: MATCH_WEIGHTS.category,
      weight: MATCH_WEIGHTS.category,
      included: true,
      reason: `Exact category match (${reportA.item.category})`
    },
    nameSimilarity: {
      earned: nameEarned,
      weight: MATCH_WEIGHTS.nameSimilarity,
      included: true,
      reason:
        nameSim.matchedTokens.length > 0
          ? `Matched keywords: ${nameSim.matchedTokens.slice(0, 5).join(', ')} (${Math.round(nameSim.ratio * 100)}% similarity)`
          : `Text similarity ${Math.round(nameSim.ratio * 100)}%`
    },
    location: {
      earned: locResult.earned,
      weight: MATCH_WEIGHTS.location,
      included: true,
      reason: locResult.reason
    },
    dateProximity: {
      earned: dateResult.earned,
      weight: MATCH_WEIGHTS.dateProximity,
      included: true,
      reason: dateResult.reason
    },
    colour: {
      earned: colourEarned,
      weight: MATCH_WEIGHTS.colour,
      included: colourIncluded,
      reason: colourReason
    },
    brandModel: {
      earned: brandEarned,
      weight: MATCH_WEIGHTS.brandModel,
      included: brandIncluded,
      reason: brandReason
    },
    rawEarned,
    maxPossible,
    normalizedScore
  };

  return {
    eligible: true,
    score: normalizedScore,
    classification,
    breakdown
  };
}
