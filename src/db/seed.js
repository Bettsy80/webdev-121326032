require('dotenv').config({ quiet: true });
const { Pool } = require('pg');

async function seed(pool, email) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(121326033)');
    const { rows: [organizer] } = await client.query(
      "SELECT id FROM users WHERE email=$1 AND role='organizer'", [email.toLowerCase()]);
    if (!organizer) throw new Error('An organizer account is required.');
    const { rows: [club] } = await client.query(
      "INSERT INTO clubs (name) VALUES ('Campus Club') ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING id");
    const { rows: [venue] } = await client.query(
      "INSERT INTO venues (name,address) VALUES ('Student Centre','University campus') ON CONFLICT (name) DO UPDATE SET name=EXCLUDED.name RETURNING id");
    for (const [index, title] of ['Robotics Workshop', 'Photo Walk', 'Debate Night'].entries()) {
      await client.query(
        `INSERT INTO events (organizer_id,club_id,venue_id,title,description,starts_at,capacity)
         SELECT $1,$2,$3,$4,'Meet other students and take part in a club activity.',now()+$5::int*interval '1 day',12
         WHERE NOT EXISTS (SELECT 1 FROM events WHERE organizer_id=$1 AND club_id=$2 AND title=$4)`,
        [organizer.id, club.id, venue.id, title, index + 1]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const email = process.argv[2];
if (!email || !process.env.DATABASE_URL || process.env.NODE_ENV === 'production') {
  console.error('For a development database, set DATABASE_URL and pass an existing organizer email.');
  process.exitCode = 1;
} else {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  seed(pool, email).then(() => console.log('Demo events are ready.')).catch(error => {
    console.error(error.code ? 'Seed failed: ' + error.code : error.message);
    process.exitCode = 1;
  }).finally(() => pool.end());
}
