import fs from 'fs/promises';
import { app } from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { runDemoSeed } from './services/seed/demoSeed';

async function bootstrap() {
  try {
    await fs.mkdir(env.uploadDir, { recursive: true });
    await connectDatabase();
    console.log(`[FindIt API] Connected to MongoDB (${env.mongoDbName})`);

    if (env.demoSeed) {
      await runDemoSeed();
      console.log('[FindIt API] Demo seed verified (idempotent)');
    }

    app.listen(env.port, () => {
      console.log(`[FindIt API] Listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[FindIt API] Fatal startup error:', err);
    process.exit(1);
  }
}

bootstrap();
