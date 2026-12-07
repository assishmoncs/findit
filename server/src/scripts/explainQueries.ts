import { connectDatabase, disconnectDatabase } from '../config/database';
import { College, Report, Match } from '../models';

/**
 * Demonstrates MongoDB query optimization via explain("executionStats")
 * on FindIt's tenant-scoped compound indexes.
 */
async function runExplainBenchmarks() {
  await connectDatabase();
  const vit = await College.findOne({ slug: 'vit-chennai' });
  if (!vit) {
    console.log('Run demo seed first before running explain benchmarks.');
    await disconnectDatabase();
    return;
  }

  console.log('=== FindIt MongoDB explain("executionStats") Report ===\n');

  // Query 1: Matching candidate retrieval (uses { tenantId: 1, "item.category": 1, eventDate: -1 })
  const q1 = await Report.find({
    tenantId: vit._id,
    'item.category': 'ACCESSORIES',
    eventDate: { $gte: new Date(Date.now() - 30 * 86400000) }
  })
    .sort({ eventDate: -1 })
    .explain('executionStats');

  console.log('1. Matching Candidate Query ({ tenantId, item.category, eventDate }):');
  console.log(JSON.stringify(q1, null, 2).slice(0, 1400));

  // Query 2: Open Lost Reports by Tenant (uses { tenantId: 1, type: 1, status: 1 })
  const q2 = await Report.find({
    tenantId: vit._id,
    type: 'LOST',
    status: 'OPEN'
  }).explain('executionStats');

  console.log('\n2. Tenant Open Lost Reports ({ tenantId, type, status }):');
  console.log(JSON.stringify(q2, null, 2).slice(0, 1400));

  // Query 3: Top Ranked Matches (uses { tenantId: 1, score: -1, status: 1 })
  const q3 = await Match.find({
    tenantId: vit._id,
    status: 'SUGGESTED'
  })
    .sort({ score: -1 })
    .limit(5)
    .explain('executionStats');

  console.log('\n3. Ranked Suggested Matches ({ tenantId, score, status }):');
  console.log(JSON.stringify(q3, null, 2).slice(0, 1400));

  await disconnectDatabase();
}

runExplainBenchmarks().catch((err) => {
  console.error(err);
  process.exit(1);
});
