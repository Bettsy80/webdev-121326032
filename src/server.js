require('dotenv').config({ quiet: true });
const { Pool } = require('pg');
const { postgres } = require('./repositories/postgres');
const { servicesFor } = require('./services');
const { googleClient } = require('./auth/google');
const { geminiClient } = require('./ai/gemini');
const { createApp } = require('./app');

async function start() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL before starting Club Events.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  try {
    await pool.query('SELECT 1 FROM registrations LIMIT 0');
  } catch {
    await pool.end();
    throw new Error('PostgreSQL is unavailable or migrations have not been applied.');
  }
  pool.on('error', () => console.error('A PostgreSQL connection was interrupted.'));
  const secure = process.env.NODE_ENV === 'production' || process.env.PUBLIC_BASE_URL?.startsWith('https://');
  const google = googleClient({
    clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackUrl: process.env.PUBLIC_BASE_URL
  });
  const model = geminiClient({ apiKey: process.env.GEMINI_API_KEY, model: process.env.MODEL_NAME });
  const app = createApp({
    services: servicesFor(postgres(pool), model),
    google,
    checkDatabase: () => pool.query({ text: 'SELECT 1', query_timeout: 3000 }),
    secure
  });
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => console.log('Club Events listening on port ' + server.address().port));
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => pool.end()));
  }
}

start().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
