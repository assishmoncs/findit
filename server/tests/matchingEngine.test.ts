import { describe, expect, it } from 'vitest';
import { evaluateMatchPair, MatchableReport } from '../src/services/matching/matchingEngine';

const baseLocation = {
  _id: 'LOC_LIB',
  campusName: 'VIT Chennai Main Campus',
  building: 'Academic Block',
  area: 'Library'
};

const sameBuildingOtherArea = {
  _id: 'LOC_LAB',
  campusName: 'VIT Chennai Main Campus',
  building: 'Academic Block',
  area: 'Computer Lab'
};

const otherBuildingSameCampus = {
  _id: 'LOC_FC',
  campusName: 'VIT Chennai Main Campus',
  building: 'Food Court',
  area: 'North Plaza'
};

function makeReport(overrides: Partial<MatchableReport>): MatchableReport {
  return {
    _id: 'R1',
    tenantId: 'COLLEGE_VIT',
    type: 'LOST',
    status: 'OPEN',
    isDeleted: false,
    item: {
      name: 'Black Leather Wallet',
      category: 'ACCESSORIES',
      colour: 'BLACK',
      brand: 'Wildcraft',
      model: 'Bi-Fold',
      description: 'Black leather wallet lost near study desk',
      tags: ['wallet', 'black', 'leather']
    },
    location: baseLocation,
    eventDate: '2026-12-05T00:00:00Z',
    ...overrides
  };
}

describe('Smart Matching Engine', () => {
  it('scores an exact match at 100 (STRONG)', () => {
    const lost = makeReport({ _id: 'L1', type: 'LOST' });
    const found = makeReport({ _id: 'F1', type: 'FOUND' });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(true);
    expect(res.score).toBe(100);
    expect(res.classification).toBe('STRONG');
  });

  it('scores a strong fuzzy/partial name match >= 80', () => {
    const lost = makeReport({ _id: 'L1', type: 'LOST' });
    const found = makeReport({
      _id: 'F2',
      type: 'FOUND',
      item: {
        name: 'Black Walet', // deliberate spelling typo
        category: 'ACCESSORIES',
        colour: 'BLACK',
        brand: 'Wildcraft',
        model: null,
        description: 'Found black leather wallet on desk',
        tags: ['wallet', 'black']
      },
      location: sameBuildingOtherArea,
      eventDate: '2026-12-06T00:00:00Z'
    });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(true);
    expect(res.score).toBeGreaterThanOrEqual(80);
    expect(res.classification).toBe('STRONG');
  });

  it('scores a weak/possible match between 60 and 79', () => {
    const lost = makeReport({
      _id: 'L2',
      type: 'LOST',
      item: {
        name: 'Scientific Calculator',
        category: 'ELECTRONICS',
        colour: 'SILVER',
        brand: 'Casio',
        model: 'fx-991EX',
        description: 'Silver calculator',
        tags: ['calculator']
      }
    });
    const found = makeReport({
      _id: 'F3',
      type: 'FOUND',
      item: {
        name: 'Silver Calculator',
        category: 'ELECTRONICS',
        colour: 'BLACK', // mismatch
        brand: 'Texas Instruments', // mismatch
        model: null,
        description: 'Found calculator',
        tags: ['calculator']
      },
      location: otherBuildingSameCampus,
      eventDate: '2026-12-10T00:00:00Z'
    });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(true);
    expect(res.score).toBeGreaterThanOrEqual(60);
    expect(res.score).toBeLessThan(80);
    expect(res.classification).toBe('POSSIBLE');
  });

  it('discards low-similarity pairs below 60 (no match)', () => {
    const lost = makeReport({
      _id: 'L3',
      type: 'LOST',
      item: {
        name: 'MacBook Pro Charger',
        category: 'ELECTRONICS',
        colour: 'WHITE',
        brand: 'Apple',
        model: '96W',
        description: 'White power brick',
        tags: ['charger', 'apple']
      }
    });
    const found = makeReport({
      _id: 'F4',
      type: 'FOUND',
      item: {
        name: 'Gaming Mouse',
        category: 'ELECTRONICS',
        colour: 'RED',
        brand: 'Logitech',
        model: 'G304',
        description: 'Wireless red mouse',
        tags: ['mouse']
      },
      location: otherBuildingSameCampus,
      eventDate: '2026-12-25T00:00:00Z'
    });
    const res = evaluateMatchPair(lost, found);
    expect(res.score).toBeLessThan(60);
    expect(res.classification).toBeNull();
  });

  it('rejects pairs outside the 30-day date window', () => {
    const lost = makeReport({ _id: 'L1', type: 'LOST', eventDate: '2026-10-01T00:00:00Z' });
    const found = makeReport({ _id: 'F1', type: 'FOUND', eventDate: '2026-12-05T00:00:00Z' });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(false);
    expect(res.rejectionReason).toContain('30-day');
  });

  it('rejects category mismatch', () => {
    const lost = makeReport({ _id: 'L1', type: 'LOST' });
    const found = makeReport({
      _id: 'F1',
      type: 'FOUND',
      item: { ...lost.item, category: 'ELECTRONICS' }
    });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(false);
    expect(res.rejectionReason).toContain('Category');
  });

  it('excludes missing optional fields (colour & brand) from denominator and normalizes to 100', () => {
    const lost = makeReport({
      _id: 'L1',
      type: 'LOST',
      item: {
        name: 'Black Leather Wallet',
        category: 'ACCESSORIES',
        colour: null,
        brand: null,
        model: null,
        description: 'Wallet lost',
        tags: ['wallet']
      }
    });
    const found = makeReport({
      _id: 'F1',
      type: 'FOUND',
      item: {
        name: 'Black Leather Wallet',
        category: 'ACCESSORIES',
        colour: 'BLACK',
        brand: 'Wildcraft',
        model: null,
        description: 'Wallet found',
        tags: ['wallet']
      }
    });
    const res = evaluateMatchPair(lost, found);
    expect(res.eligible).toBe(true);
    expect(res.breakdown?.maxPossible).toBe(85); // 100 - 10 (colour) - 5 (brand)
    expect(res.breakdown?.colour.included).toBe(false);
    expect(res.breakdown?.brandModel.included).toBe(false);
    expect(res.score).toBe(100);
  });

  it('excludes same-type reports (LOST vs LOST)', () => {
    const a = makeReport({ _id: 'L1', type: 'LOST' });
    const b = makeReport({ _id: 'L2', type: 'LOST' });
    expect(evaluateMatchPair(a, b).eligible).toBe(false);
  });

  it('blocks cross-tenant matching strictly', () => {
    const a = makeReport({ _id: 'L1', tenantId: 'COLLEGE_VIT', type: 'LOST' });
    const b = makeReport({ _id: 'F1', tenantId: 'COLLEGE_CUSAT', type: 'FOUND' });
    const res = evaluateMatchPair(a, b);
    expect(res.eligible).toBe(false);
    expect(res.rejectionReason).toContain('Cross-tenant');
  });

  it('never matches a report against itself', () => {
    const a = makeReport({ _id: 'SAME_ID', type: 'LOST' });
    expect(evaluateMatchPair(a, a).eligible).toBe(false);
  });
});
