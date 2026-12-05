import { Migration } from '@medusajs/framework/mikro-orm/migrations';
import { ANALYTICS_SCHEMA_UP_SQL, ANALYTICS_SCHEMA_DOWN_SQL } from '../schema';

/**
 * Migration20261205000000
 *
 * Additive marketing attribution, GA4 transactional outbox,
 * daily rollup, and 1-month Excel archive staging tables in medusa_db.
 * Fully reversible without altering Medusa core tables or strapi_db.
 */
export class Migration20261205000000 extends Migration {
  override async up(): Promise<void> {
    for (const stmt of ANALYTICS_SCHEMA_UP_SQL) {
      this.addSql(stmt);
    }
  }

  override async down(): Promise<void> {
    for (const stmt of ANALYTICS_SCHEMA_DOWN_SQL) {
      this.addSql(stmt);
    }
  }
}
