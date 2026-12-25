// Prints the SQL that would bring a migrated database up to the entities. Run: npm run migration:write
import { DataSource } from 'typeorm';
import { databaseOptions } from '../common/database.js';

const db = await new DataSource(
  await databaseOptions({ databaseUrl: undefined, databaseSsl: false }),
).initialize();
const { upQueries } = await db.driver.createSchemaBuilder().log();
console.log(upQueries.map((q) => `${q.query};`).join('\n') || '-- The migrations match the entities.');
process.exit(0);
