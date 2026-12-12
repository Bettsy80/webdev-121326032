const { readFile, readdir } = require('node:fs/promises');
const { join } = require('node:path');
const { Pool } = require('pg');

async function migrate(pool) {
  const folder = join(__dirname, '../../migrations');
  const files = (await readdir(folder)).filter(file => /^\d+_.+\.sql$/.test(file)).sort();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(121326032)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)');
    for (const file of files) {
      const applied = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file]);
      if (applied.rowCount) continue;
      await client.query(await readFile(join(folder, file), 'utf8'));
      await client.query('INSERT INTO schema_migrations VALUES ($1)', [file]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  require('dotenv').config({ quiet: true });
  if (!process.env.DATABASE_URL) {
    console.error('Set DATABASE_URL before running migrations.');
    process.exitCode = 1;
  } else {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    migrate(pool).then(() => console.log('Migrations applied.')).catch(error => {
      console.error('Migration failed:', error.code || error.name);
      process.exitCode = 1;
    }).finally(() => pool.end());
  }
}

module.exports = { migrate };
