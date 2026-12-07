import { Types } from 'mongoose';
import { ILocation, IReport, Location, Match, Report } from '../../models';
import { createNotification } from '../notifications/notificationService';
import {
  evaluateMatchPair,
  MATCH_THRESHOLDS,
  MatchableLocation,
  MatchableReport
} from './matchingEngine';

function toMatchableReport(report: IReport, location: ILocation): MatchableReport {
  const loc: MatchableLocation = {
    _id: String(location._id),
    campusName: location.campusName,
    building: location.building,
    area: location.area
  };

  return {
    _id: String(report._id),
    tenantId: String(report.tenantId),
    type: report.type,
    status: report.status,
    isDeleted: report.isDeleted,
    item: {
      name: report.item.name,
      category: report.item.category,
      colour: report.item.colour,
      brand: report.item.brand,
      model: report.item.model,
      description: report.item.description,
      tags: report.item.tags
    },
    location: loc,
    eventDate: report.eventDate
  };
}

/**
 * Runs tenant-isolated smart matching for a newly created or updated report.
 * Evaluates opposite-type OPEN reports in the same college within a 30-day window,
 * persists matches >= 60 without duplicates, and notifies reporters without spamming.
 */
export async function generateMatchesForReport(reportId: Types.ObjectId | string): Promise<number> {
  const sourceReport = await Report.findById(reportId);
  if (!sourceReport || sourceReport.isDeleted || sourceReport.status !== 'OPEN') {
    return 0;
  }

  const sourceLocation = await Location.findOne({
    _id: sourceReport.locationId,
    tenantId: sourceReport.tenantId
  });
  if (!sourceLocation) return 0;

  const oppositeType = sourceReport.type === 'LOST' ? 'FOUND' : 'LOST';
  const windowMs = MATCH_THRESHOLDS.MAX_DATE_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const minDate = new Date(sourceReport.eventDate.getTime() - windowMs);
  const maxDate = new Date(sourceReport.eventDate.getTime() + windowMs);

  const candidates = await Report.find({
    tenantId: sourceReport.tenantId,
    type: oppositeType,
    status: 'OPEN',
    isDeleted: false,
    'item.category': sourceReport.item.category,
    eventDate: { $gte: minDate, $lte: maxDate },
    _id: { $ne: sourceReport._id }
  }).limit(100);

  if (candidates.length === 0) return 0;

  const locIds = Array.from(new Set(candidates.map((c) => String(c.locationId))));
  const locations = await Location.find({
    _id: { $in: locIds },
    tenantId: sourceReport.tenantId
  });
  const locationMap = new Map(locations.map((l) => [String(l._id), l]));

  const matchableSource = toMatchableReport(sourceReport, sourceLocation);

  const scoredCandidates: Array<{
    candidate: IReport;
    score: number;
    classification: 'STRONG' | 'POSSIBLE';
    breakdown: NonNullable<ReturnType<typeof evaluateMatchPair>['breakdown']>;
  }> = [];

  for (const candidate of candidates) {
    const candLoc = locationMap.get(String(candidate.locationId));
    if (!candLoc) continue;

    const evalResult = evaluateMatchPair(
      matchableSource,
      toMatchableReport(candidate, candLoc)
    );

    if (evalResult.eligible && evalResult.classification && evalResult.breakdown) {
      scoredCandidates.push({
        candidate,
        score: evalResult.score,
        classification: evalResult.classification,
        breakdown: evalResult.breakdown
      });
    }
  }

  // Rank descending and persist top 5 matches
  scoredCandidates.sort((a, b) => b.score - a.score);
  const topFive = scoredCandidates.slice(0, 5);

  let persistedCount = 0;

  for (const item of topFive) {
    const lostReport = sourceReport.type === 'LOST' ? sourceReport : item.candidate;
    const foundReport = sourceReport.type === 'FOUND' ? sourceReport : item.candidate;

    const existing = await Match.findOne({
      tenantId: sourceReport.tenantId,
      lostReportId: lostReport._id,
      foundReportId: foundReport._id
    });

    if (existing) {
      // Do not overwrite resolved/claimed/dismissed matches
      if (existing.status === 'RESOLVED' || existing.status === 'CLAIMED') {
        continue;
      }
      const scoreChangedSignificantly = Math.abs(existing.score - item.score) >= 5;
      existing.score = item.score;
      existing.classification = item.classification;
      existing.scoreBreakdown = item.breakdown;
      if (scoreChangedSignificantly) {
        existing.notifiedScore = item.score;
      }
      await existing.save();
      persistedCount++;

      if (scoreChangedSignificantly) {
        await notifyMatchParties(sourceReport.tenantId, existing._id as Types.ObjectId, lostReport, foundReport, item.score);
      }
    } else {
      const created = await Match.create({
        tenantId: sourceReport.tenantId,
        lostReportId: lostReport._id,
        foundReportId: foundReport._id,
        score: item.score,
        classification: item.classification,
        scoreBreakdown: item.breakdown,
        status: 'SUGGESTED',
        notifiedScore: item.score
      });
      persistedCount++;

      await notifyMatchParties(sourceReport.tenantId, created._id as Types.ObjectId, lostReport, foundReport, item.score);
    }
  }

  return persistedCount;
}

async function notifyMatchParties(
  tenantId: Types.ObjectId,
  matchId: Types.ObjectId,
  lostReport: IReport,
  foundReport: IReport,
  score: number
): Promise<void> {
  const label = score >= 80 ? 'Strong match' : 'Possible match';

  await createNotification({
    tenantId,
    userId: lostReport.reporterId,
    type: 'MATCH_FOUND',
    title: `${label} (${score}%) found for "${lostReport.item.name}"`,
    message: `A found item "${foundReport.item.name}" matches your lost report with a ${score}% score. Review the breakdown and submit a claim if it is yours.`,
    referenceId: matchId,
    referenceType: 'MATCH'
  });

  if (String(foundReport.reporterId) !== String(lostReport.reporterId)) {
    await createNotification({
      tenantId,
      userId: foundReport.reporterId,
      type: 'MATCH_FOUND',
      title: `${label} (${score}%) for your found report`,
      message: `Your found report "${foundReport.item.name}" matched a lost item report ("${lostReport.item.name}").`,
      referenceId: matchId,
      referenceType: 'MATCH'
    });
  }
}
