const { Pool } = require('pg');
const { postgres } = require('../repositories/postgres');
const { servicesFor } = require('./index');

function mcpRuntime(connectionString) {
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 4000 });
  pool.on('error', () => console.error('A PostgreSQL connection was interrupted.'));
  return { services: servicesFor(postgres(pool)), close: () => pool.end() };
}

module.exports = { mcpRuntime };
