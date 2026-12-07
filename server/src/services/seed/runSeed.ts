import { connectDatabase, disconnectDatabase } from '../../config/database';
import { runDemoSeed } from './demoSeed';

async function main() {
  await connectDatabase();
  await runDemoSeed();
  console.log('FindIt demo seed completed (idempotent).');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
