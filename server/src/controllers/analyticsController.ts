import { NextFunction, Request, Response } from 'express';
import { Claim, College, Match, Report, User } from '../models';
import { getTenantObjectId } from '../middleware/tenant';
import { sendSuccess } from '../utils/apiResponse';

/**
 * College-level analytics computed using MongoDB aggregation pipelines.
 */
export async function getCollegeAnalytics(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const tenantId = getTenantObjectId(req);

    const [
      summaryCounts,
      byCategory,
      byLocation,
      trendsOverTime,
      pendingClaimsCount,
      totalUsers,
      activeMatchesCount
    ] = await Promise.all([
      // 1. Lost vs Found, Open, Returned summary
      Report.aggregate([
        { $match: { tenantId, isDeleted: false } },
        {
          $group: {
            _id: null,
            totalReports: { $sum: 1 },
            totalLost: { $sum: { $cond: [{ $eq: ['$type', 'LOST'] }, 1, 0] } },
            totalFound: { $sum: { $cond: [{ $eq: ['$type', 'FOUND'] }, 1, 0] } },
            openReports: { $sum: { $cond: [{ $eq: ['$status', 'OPEN'] }, 1, 0] } },
            reservedReports: { $sum: { $cond: [{ $eq: ['$status', 'RESERVED'] }, 1, 0] } },
            returnedReports: { $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] } },
            returnedFoundItems: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$type', 'FOUND'] }, { $eq: ['$status', 'RETURNED'] }] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]),

      // 2. Category-wise distribution
      Report.aggregate([
        { $match: { tenantId, isDeleted: false } },
        {
          $group: {
            _id: '$item.category',
            total: { $sum: 1 },
            lost: { $sum: { $cond: [{ $eq: ['$type', 'LOST'] }, 1, 0] } },
            found: { $sum: { $cond: [{ $eq: ['$type', 'FOUND'] }, 1, 0] } },
            returned: { $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] } }
          }
        },
        { $project: { _id: 0, category: '$_id', total: 1, lost: 1, found: 1, returned: 1 } },
        { $sort: { total: -1 } }
      ]),

      // 3. Location-wise reports with $lookup
      Report.aggregate([
        { $match: { tenantId, isDeleted: false } },
        {
          $group: {
            _id: '$locationId',
            total: { $sum: 1 },
            lost: { $sum: { $cond: [{ $eq: ['$type', 'LOST'] }, 1, 0] } },
            found: { $sum: { $cond: [{ $eq: ['$type', 'FOUND'] }, 1, 0] } }
          }
        },
        {
          $lookup: {
            from: 'locations',
            localField: '_id',
            foreignField: '_id',
            as: 'location'
          }
        },
        { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            locationId: '$_id',
            label: {
              $concat: [
                { $ifNull: ['$location.building', 'Unknown'] },
                {
                  $cond: [
                    { $ifNull: ['$location.area', false] },
                    { $concat: [' - ', '$location.area'] },
                    ''
                  ]
                }
              ]
            },
            total: 1,
            lost: 1,
            found: 1
          }
        },
        { $sort: { total: -1 } },
        { $limit: 10 }
      ]),

      // 4. Recovery & reporting trends over last 30 days grouped by day
      Report.aggregate([
        {
          $match: {
            tenantId,
            isDeleted: false,
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            lost: { $sum: { $cond: [{ $eq: ['$type', 'LOST'] }, 1, 0] } },
            found: { $sum: { $cond: [{ $eq: ['$type', 'FOUND'] }, 1, 0] } },
            returned: { $sum: { $cond: [{ $eq: ['$status', 'RETURNED'] }, 1, 0] } }
          }
        },
        { $project: { _id: 0, date: '$_id', lost: 1, found: 1, returned: 1 } },
        { $sort: { date: 1 } }
      ]),

      Claim.countDocuments({ tenantId, status: { $in: ['PENDING', 'UNDER_REVIEW'] } }),
      User.countDocuments({ tenantId }),
      Match.countDocuments({ tenantId, status: 'SUGGESTED' })
    ]);

    const summary = summaryCounts[0] || {
      totalReports: 0,
      totalLost: 0,
      totalFound: 0,
      openReports: 0,
      reservedReports: 0,
      returnedReports: 0,
      returnedFoundItems: 0
    };

    const recoveryRate =
      summary.totalFound > 0
        ? Number(((summary.returnedFoundItems / summary.totalFound) * 100).toFixed(1))
        : 0;

    return sendSuccess(res, {
      overview: {
        totalReports: summary.totalReports,
        totalLost: summary.totalLost,
        totalFound: summary.totalFound,
        openReports: summary.openReports,
        reservedReports: summary.reservedReports,
        returnedItems: summary.returnedFoundItems,
        pendingClaims: pendingClaimsCount,
        activeMatches: activeMatchesCount,
        totalUsers,
        recoveryRate
      },
      byCategory,
      byLocation,
      trendsOverTime
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Platform-wide analytics for Platform Admin using MongoDB aggregation pipelines.
 */
export async function getPlatformAnalytics(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> {
  try {
    const [
      totalColleges,
      activeColleges,
      totalUsers,
      totalReports,
      totalReturned,
      totalClaims,
      reportsByCollege
    ] = await Promise.all([
      College.countDocuments(),
      College.countDocuments({ status: 'ACTIVE' }),
      User.countDocuments(),
      Report.countDocuments({ isDeleted: false }),
      Report.countDocuments({ isDeleted: false, type: 'FOUND', status: 'RETURNED' }),
      Claim.countDocuments(),
      Report.aggregate([
        { $match: { isDeleted: false } },
        {
          $group: {
            _id: '$tenantId',
            totalReports: { $sum: 1 },
            lost: { $sum: { $cond: [{ $eq: ['$type', 'LOST'] }, 1, 0] } },
            found: { $sum: { $cond: [{ $eq: ['$type', 'FOUND'] }, 1, 0] } },
            returned: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$type', 'FOUND'] }, { $eq: ['$status', 'RETURNED'] }] },
                  1,
                  0
                ]
              }
            }
          }
        },
        {
          $lookup: {
            from: 'colleges',
            localField: '_id',
            foreignField: '_id',
            as: 'college'
          }
        },
        { $unwind: '$college' },
        {
          $project: {
            _id: 0,
            collegeId: '$_id',
            collegeName: '$college.name',
            slug: '$college.slug',
            totalReports: 1,
            lost: 1,
            found: 1,
            returned: 1
          }
        },
        { $sort: { totalReports: -1 } }
      ])
    ]);

    return sendSuccess(res, {
      overview: {
        totalColleges,
        activeColleges,
        totalUsers,
        totalReports,
        totalReturned,
        totalClaims
      },
      reportsByCollege
    });
  } catch (err) {
    return next(err);
  }
}
