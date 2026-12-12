const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { spawn } = require('node:child_process');
const { Pool } = require('pg');
const { httpApp } = require('./http-fixture');
const { migrate } = require('../src/db/migrate');
const { postgres } = require('../src/repositories/postgres');
const { servicesFor } = require('../src/services');

const database = process.env.TEST_DATABASE_URL;
const backend = database ? test : test.skip;
const password = 'Club-test-password';

async function fixture(t) {
  const schema = 'club_test_' + randomBytes(10).toString('hex');
  const admin = new Pool({ connectionString: database });
  await admin.query('CREATE SCHEMA ' + schema);
  const url = new URL(database);
  url.searchParams.set('options', '-c search_path=' + schema);
  const pool = new Pool({ connectionString: url.href });
  t.after(async () => {
    await pool.end();
    await admin.query('DROP SCHEMA ' + schema + ' CASCADE');
    await admin.end();
  });
  await migrate(pool);
  const repository = postgres(pool);
  const services = servicesFor(repository);
  const google = {
    authorizationUrl(state) { return '/fake-google?state=' + state; },
    profile: async code => ({
      sub: 'google-student', email: 'first@example.test', name: 'First Student',
      email_verified: code !== 'unverified'
    })
  };
  const http = await httpApp(t, services, google);
  return { pool, url, http, services };
}

const credentials = name => ({ name, email: name.toLowerCase() + '@example.test', password });

async function signIn(http, name) {
  const body = credentials(name);
  const created = await http('/api/auth/register', { method: 'POST', body });
  assert.equal(created.status, 201);
  const result = await http('/api/auth/login', { method: 'POST', body });
  assert.equal(result.status, 200);
  assert.equal(result.body.next, '/events');
  return { cookie: result.cookies[0], id: result.body.user.id };
}

async function arrange({ pool, http }, capacities = [1, 2, 3]) {
  const organizer = await signIn(http, 'Organizer');
  await pool.query("UPDATE users SET role = 'organizer' WHERE id = $1", [organizer.id]);
  await pool.query("INSERT INTO clubs (name) VALUES ('Robotics')");
  await pool.query("INSERT INTO venues (name,address) VALUES ('Lab','Campus')");
  for (const [index, capacity] of capacities.entries()) {
    await pool.query(
      "INSERT INTO events (organizer_id,club_id,venue_id,title,description,starts_at,capacity) VALUES ($1,1,1,$2,'Workshop',now()+interval '1 day'+$3*interval '1 hour',$4)",
      [organizer.id, 'Event ' + (index + 1), index, capacity]);
  }
  return organizer;
}

const reserve = (http, id, cookie) => http('/api/events/' + id + '/registrations', { method: 'POST', cookie });

backend('AC-1 AC-2 AC-3 AC-22 registers once and signs in only with correct local credentials', async t => {
  const { http, pool } = await fixture(t);
  const { cookie } = await signIn(http, 'First');
  assert.equal((await http('/events', { cookie })).status, 200);
  const duplicate = await http('/api/auth/register', { method: 'POST', body: credentials('First') });
  assert.equal(duplicate.status, 409);
  const invalid = await http('/api/auth/login', { method: 'POST', body: { ...credentials('First'), password: 'wrong' } });
  assert.equal(invalid.status, 401);
  assert.ok(invalid.body.message);
  assert.deepEqual(invalid.cookies, []);
  assert.equal((await http('/events')).location, '/login');
  const { rows } = await pool.query('SELECT password_hash FROM users');
  assert.equal(rows.length, 1);
  assert.match(rows[0].password_hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
});

backend('AC-5 AC-20 AC-21 event screen and API reflect the three PostgreSQL fixtures and subsequent deletion', async t => {
  const context = await fixture(t);
  const { http, pool } = context;
  await arrange(context);
  const { cookie } = await signIn(http, 'First');
  const page = await http('/events', { cookie });
  assert.match(page.body, /\/assets\/app\.js/);
  const list = await http('/api/events', { cookie });
  const expected = await pool.query(
    'SELECT title, starts_at, capacity AS remaining, venues.name AS venue FROM events JOIN venues ON venue_id = venues.id ORDER BY starts_at');
  assert.deepEqual(list.body.map(({ title, starts_at, remaining, venue }) => ({ title, starts_at, remaining, venue })),
    JSON.parse(JSON.stringify(expected.rows)));
  await pool.query('DELETE FROM events WHERE id = 2');
  assert.deepEqual((await http('/api/events', { cookie })).body.map(event => event.title), ['Event 1', 'Event 3']);
});

backend('AC-6 AC-7 organizers create and edit only their events, and invalid capacity writes no row', async t => {
  const context = await fixture(t);
  const { http, pool } = context;
  const organizer = await arrange(context, []);
  const input = {
    title: 'Future event', description: 'Details', clubId: 1, venueId: 1,
    startsAt: new Date(Date.now() + 86400000).toISOString(), capacity: 2
  };
  const create = body => http('/api/events', { method: 'POST', cookie: organizer.cookie, body });
  assert.equal((await create({ ...input, capacity: 0 })).status, 422);
  assert.equal((await create({ ...input, capacity: -1 })).status, 422);
  assert.equal((await pool.query('SELECT id FROM events')).rowCount, 0);
  const result = await create(input);
  assert.equal(result.status, 201);
  const { rows } = await pool.query('SELECT organizer_id FROM events');
  assert.deepEqual(rows, [{ organizer_id: organizer.id }]);
  assert.equal((await http('/api/events', { cookie: organizer.cookie })).body[0].title, input.title);
  const other = await signIn(http, 'Other');
  await pool.query("UPDATE users SET role = 'organizer' WHERE id = $1", [other.id]);
  const edit = (cookie, body) => http('/api/events/' + result.body.id, { method: 'PATCH', cookie, body });
  assert.equal((await edit(other.cookie, input)).status, 403);
  assert.equal((await edit(organizer.cookie, { ...input, title: 'New title' })).body.title, 'New title');
});

backend('AC-8 AC-9 AC-10 AC-11 AC-12 AC-24 AC-25 AC-26 AC-27 AC-28 AC-29 reservation API persists only authorized changes', async t => {
  const context = await fixture(t);
  const { http, pool } = context;
  await arrange(context);
  const first = await signIn(http, 'First');
  const second = await signIn(http, 'Second');
  assert.equal((await reserve(http, 1)).status, 401);
  assert.equal((await pool.query('SELECT id FROM registrations')).rowCount, 0);
  const created = await reserve(http, 1, first.cookie);
  assert.equal(created.status, 201);
  assert.equal((await reserve(http, 1, first.cookie)).body.code, 'ALREADY_REGISTERED');
  const full = await reserve(http, 1, second.cookie);
  assert.equal(full.status, 409);
  assert.equal(full.body.code, 'EVENT_FULL');
  const registration = '/api/registrations/' + created.body.id;
  assert.equal((await http(registration, { method: 'DELETE', cookie: second.cookie })).status, 403);
  assert.deepEqual((await pool.query('SELECT user_id FROM registrations')).rows, [{ user_id: first.id }]);
  assert.equal((await http('/api/events/1', { cookie: first.cookie })).body.remaining, 0);
  assert.equal((await http(registration, { method: 'DELETE', cookie: first.cookie })).status, 200);
  assert.deepEqual((await http('/api/registrations', { cookie: first.cookie })).body, []);
  assert.equal((await http('/api/events/1', { cookie: first.cookie })).body.remaining, 1);
  assert.equal((await pool.query('SELECT id FROM registrations')).rowCount, 0);
  assert.equal((await reserve(http, 1, first.cookie)).status, 201);
});

backend('AC-25 simultaneous contenders for the last seat produce exactly one registration', async t => {
  const context = await fixture(t);
  await arrange(context);
  const first = await signIn(context.http, 'First');
  const second = await signIn(context.http, 'Second');
  const results = await Promise.all([reserve(context.http, 1, first.cookie), reserve(context.http, 1, second.cookie)]);
  assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
  assert.equal((await context.pool.query('SELECT id FROM registrations')).rowCount, 1);
});

backend('AC-13 Google identity only links via the authenticated flow and then signs in to the same user', async t => {
  const { http, pool } = await fixture(t);
  const first = await signIn(http, 'First');
  async function authorize(initial, code, session) {
    const redirect = initial.location || initial.body.next;
    const state = new URL(redirect, 'http://localhost').searchParams.get('state');
    const cookie = [initial.cookies[0], session].filter(Boolean).join('; ');
    return http('/auth/google/callback?state=' + state + '&code=' + code, { cookie });
  }
  assert.equal((await authorize(await http('/auth/google/login'), 'unverified')).status, 401);
  assert.equal((await authorize(await http('/auth/google/login'), 'verified')).status, 409);
  const link = await http('/auth/google/link', { method: 'POST', cookie: first.cookie });
  assert.equal((await authorize(link, 'verified', first.cookie)).status, 302);
  assert.equal((await authorize(link, 'verified', first.cookie)).status, 401);
  const signedIn = await authorize(await http('/auth/google/login'), 'verified');
  assert.equal(signedIn.status, 302);
  assert.equal((await http('/api/me', { cookie: signedIn.cookies.at(-1) })).body.id, first.id);
  assert.equal((await pool.query('SELECT id FROM users')).rowCount, 1);
});

function mcpCall(url, token, name, args = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['mcp-server/server.js'], {
      env: { ...process.env, DATABASE_URL: url.href, MCP_TOKEN: token },
      timeout: 8000, stdio: ['pipe', 'pipe', 'pipe']
    });
    let stdout = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.on('error', reject);
    child.on('close', code => {
      if (code !== 0) return reject(new Error('MCP child exited with code ' + code));
      try { resolve(JSON.parse(stdout).result); } catch (error) { reject(error); }
    });
    child.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) + '\n');
  });
}

backend('AC-16 AC-17 AC-18 project tools verify token identity and enforce the shared database rules', async t => {
  const context = await fixture(t);
  const { http, pool, url } = context;
  await arrange(context);
  const first = await signIn(http, 'First');
  const second = await signIn(http, 'Second');
  const { body: { token } } = await http('/api/auth/mcp-token', { method: 'POST', cookie: second.cookie });
  const list = await mcpCall(url, token, 'list_events');
  assert.equal(list.isError, false);
  assert.equal(JSON.parse(list.content[0].text)[0].remaining, 1);
  assert.equal((await pool.query('SELECT id FROM registrations')).rowCount, 0);
  const created = await reserve(http, 1, first.cookie);
  const full = await mcpCall(url, token, 'register_for_event', { eventId: 1 });
  assert.equal(full.isError, true);
  assert.match(full.content[0].text, /no seats/);
  const foreign = await mcpCall(url, token, 'cancel_registration', { registrationId: created.body.id });
  assert.equal(foreign.isError, true);
  assert.match(foreign.content[0].text, /your own/);
  assert.equal((await mcpCall(url, token, 'list_events', { userId: first.id })).isError, true);
  assert.equal((await mcpCall(url, 'invalid', 'list_events')).isError, true);
  assert.deepEqual((await pool.query('SELECT user_id FROM registrations')).rows, [{ user_id: first.id }]);
  const seat = await mcpCall(url, token, 'register_for_event', { eventId: 2 });
  assert.equal(seat.isError, false);
  const id = JSON.parse(seat.content[0].text).id;
  assert.equal((await mcpCall(url, token, 'cancel_registration', { registrationId: id })).isError, false);
});
