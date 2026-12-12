const { test } = require('node:test');
const assert = require('node:assert/strict');
const { httpApp } = require('./http-fixture');
const { servicesFor } = require('../src/services');
const { fallback, descriptionService } = require('../src/services/descriptions');

test('AC-4 AC-19 AC-23 AC-27 authentication protects HTML and the API', async t => {
  const http = await httpApp(t, servicesFor({}));
  const page = await http('/events');
  assert.equal(page.status, 302);
  assert.equal(page.location, '/login');
  assert.equal((await http('/api/events')).status, 401);
  assert.equal((await http('/api/events/1/registrations', { method: 'POST' })).status, 401);
  assert.equal((await http('/api/registrations/1', { method: 'DELETE' })).status, 401);
  assert.equal((await http('/api/events/1/registrations', {
    method: 'POST', headers: { 'Content-Type': 'text/plain' }
  })).status, 401);
});

test('AC-9 AC-25 AC-12 AC-28 API maps full events and foreign registrations to 409 and 403', async t => {
  const user = { id: 2, role: 'student' };
  const data = {
    sessionUser: async () => user,
    transaction: work => work(data),
    lockEvent: async () => ({ capacity: 1, starts_at: new Date(Date.now() + 60000) }),
    findRegistration: async () => null,
    countRegistrations: async () => 1,
    registration: async () => ({ user_id: 1, event_id: 1 })
  };
  const http = await httpApp(t, servicesFor(data));
  const cookie = 'club_session=' + 'a'.repeat(43);
  const full = await http('/api/events/1/registrations', { method: 'POST', cookie });
  assert.equal(full.status, 409);
  assert.equal(full.body.code, 'EVENT_FULL');
  assert.ok(full.body.message);
  const foreign = await http('/api/registrations/1', { method: 'DELETE', cookie });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.body.code, 'FORBIDDEN');
});

test('AC-14 returns the fake model suggestion via HTTP without a save operation', async t => {
  let prompt;
  const fake = { suggest: async event => { prompt = event; return 'Build a robot with the club.'; } };
  const services = servicesFor({ sessionUser: async () => ({ id: 1, role: 'organizer' }) }, fake);
  const http = await httpApp(t, services);
  const body = { title: 'Robots', date: '2027-01-01', venue: 'Lab', notes: '' };
  const result = await http('/api/descriptions/suggest', { method: 'POST', cookie: 'club_session=' + 'a'.repeat(43), body });
  assert.equal(result.status, 200);
  assert.equal(result.body.suggestion, 'Build a robot with the club.');
  assert.deepEqual(prompt, body);
});

test('AC-15 unavailable, rate-limited, invalid and timed-out fake model clients all return the fallback', async () => {
  const user = { id: 1, role: 'organizer' };
  const event = { title: 'Robots', date: '2027-01-01', venue: 'Lab' };
  let signal;
  for (const client of [
    null,
    { suggest: async () => { throw new Error('429'); } },
    { suggest: async () => '<script>invalid</script>' },
    { suggest: (_, requestSignal) => { signal = requestSignal; return new Promise(() => {}); } }
  ]) {
    assert.deepEqual(await descriptionService(client, 10).suggest(user, event),
      { suggestion: null, message: fallback });
  }
  assert.equal(signal.aborted, true);
});


test('AC-13 Google callback requires the initiating browser and creates a session after verification', async t => {
  let attempt;
  const services = servicesFor({
    createOAuthAttempt(state, browser, verifier, linkedSession) {
      attempt = { state, browser, verifier, linked_session: linkedSession };
    },
    takeOAuthAttempt(state, browser) {
      if (attempt?.state !== state || attempt.browser !== browser) return null;
      const matched = attempt;
      attempt = null;
      return matched;
    },
    userByGoogle: subject => subject === 'verified-fixture' ? { id: 1, name: 'Student', role: 'student' } : null,
    createSession(hash, id, purpose) {
      assert.match(hash, /^[a-f0-9]{64}$/);
      assert.equal(id, 1);
      assert.equal(purpose, 'web');
    }
  });
  const google = {
    authorizationUrl: state => '/test-provider?state=' + state,
    profile: code => {
      assert.equal(code, 'fixture-code');
      return { sub: 'verified-fixture', email_verified: true };
    }
  };
  const http = await httpApp(t, services, google);
  const start = await http('/auth/google/login');
  assert.equal(start.status, 302);
  const callback = '/auth/google/callback?' + start.location.split('?')[1];
  assert.equal((await http(callback + '&code=fixture-code')).status, 401);
  assert.equal((await http(callback, { cookie: start.cookies[0] })).body.includes('cancelled'), true);
  const retry = await http('/auth/google/login');
  const next = '/auth/google/callback?' + retry.location.split('?')[1] + '&code=fixture-code';
  const success = await http(next, { cookie: retry.cookies[0] });
  assert.equal(success.status, 302);
  assert.equal(success.location, '/events');
  assert.ok(success.cookies.some(cookie => cookie.startsWith('club_session=')));
  assert.equal((await http(next, { cookie: retry.cookies[0] })).status, 401);
});

test('AC-14 AC-15 Gemini adapter sends only event fields and safely rejects a provider error', async () => {
  const { geminiClient } = require('../src/ai/gemini');
  assert.equal(geminiClient({}), null);
  const event = { title: 'Robots', date: '2027-01-01', venue: 'Lab', notes: '' };
  const signal = new AbortController().signal;
  const client = geminiClient({
    apiKey: 'fixture-only',
    fetcher: async (url, options) => {
      assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com');
      assert.equal(options.signal, signal);
      const { contents } = JSON.parse(options.body);
      assert.deepEqual(JSON.parse(contents[0].parts[0].text), event);
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ thought: true, text: 'hidden' }, { text: 'Join the club.' }] } }] }) };
    }
  });
  assert.equal(await client.suggest(event, signal), 'Join the club.');
  const unavailable = geminiClient({ apiKey: 'fixture-only', fetcher: async () => ({ ok: false }) });
  await assert.rejects(unavailable.suggest(event, signal), { message: 'Model request failed' });
});
