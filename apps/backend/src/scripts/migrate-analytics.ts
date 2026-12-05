import 'dotenv/config';
import { ensureAnalyticsSchema, getAnalyticsPool } from '../modules/analytics/index';

async function main() {
  const pool = getAnalyticsPool();
  try {
    await ensureAnalyticsSchema(pool, true);
    const res = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND (table_name LIKE 'analytics_%' OR table_name LIKE 'marketing_%')
       ORDER BY table_name;`
    );
    console.log('ANALYTICS SCHEMA READY TABLES:', res.rows.map((r) => r.table_name));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
