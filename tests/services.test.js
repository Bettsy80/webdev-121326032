const { test } = require('node:test');
const assert = require('node:assert/strict');
const { authService, tokenHash } = require('../src/services/auth');
const { eventService } = require('../src/services/events');
const { registrationService } = require('../src/services/registrations');
const { descriptionService, fallback } = require('../src/services/descriptions');
const { validId, requiredText } = require('../src/services/rules');
const { httpApp } = require('./http-fixture');
const { servicesFor } = require('../src/services');

const student = { id: 1, role: 'student', name: 'Test Student' };
const organizer = { id: 2, role: 'organizer' };
const profile = { sub: 'test-google-id', email_verified: true, email: 'test@example.test' };
const duplicate = Object.assign(new Error('Duplicate'), { code: '23505' });
const outage = new Error('Fixture connection unavailable');
const future = '2099-01-01T12:00:00Z';

test('AC-1 AC-2 AC-3 local credentials are validated, hashed and checked', async () => {
  let row;
  let writeError;
  const auth = authService({
    createUser(input) {
      if (writeError) throw writeError;
      assert.equal(input.email, 'test@example.test');
      assert.notEqual(input.passwordHash, 'fixture-password');
      row = { ...student, password_hash: input.passwordHash };
      return row;
    },
    userByEmail: email => email === 'test@example.test' ? row : undefined
  });
  const input = { name: 'Test Student', email: ' TEST@example.test ', password: 'fixture-password' };
  await assert.rejects(auth.register({ ...input, email: 'invalid' }), { code: 'INVALID_EMAIL' });
  for (const password of [null, 'short', 'a'.repeat(129)]) {
    await assert.rejects(auth.register({ ...input, password }), { code: 'INVALID_PASSWORD' });
  }
  assert.deepEqual(await auth.register(input), student);
  assert.deepEqual(await auth.login(input), student);
  for (const password of [null, 'wrong', 'a'.repeat(129)]) {
    await assert.rejects(auth.login({ ...input, password }), { code: 'INVALID_CREDENTIALS' });
  }
  await assert.rejects(auth.login({ ...input, email: 'unknown@example.test' }), { code: 'INVALID_CREDENTIALS' });
  writeError = duplicate;
  await assert.rejects(auth.register(input), { code: 'ACCOUNT_EXISTS' });
  writeError = outage;
  await assert.rejects(auth.register(input), outage);
});

test('AC-13 verified Google identities link only to their owner and handle races', async () => {
  let identity;
  let emailOwner;
  let writeError;
  let concurrent;
  let linkResult = student;
  const auth = authService({
    userByGoogle() {
      if (concurrent && writeError === duplicate) {
        const result = identity;
        identity = concurrent;
        return result;
      }
      return identity;
    },
    userByEmail: () => emailOwner,
    linkGoogle: () => {
      if (writeError) throw writeError;
      return linkResult;
    },
    createUser(input) {
      if (writeError) throw writeError;
      assert.equal(input.subject, profile.sub);
      return { ...student, name: input.name };
    }
  });
  for (const invalid of [null, { ...profile, email_verified: false }, ...[1, '', 'x'.repeat(256)].map(sub => ({ ...profile, sub }))]) {
    await assert.rejects(auth.googleLogin(invalid), { code: 'GOOGLE_UNVERIFIED' });
  }
  assert.equal((await auth.googleLogin(profile)).name, profile.email);
  assert.equal((await auth.googleLogin({ ...profile, name: student.name })).name, student.name);
  assert.deepEqual(await auth.googleLogin(profile, student), student);
  linkResult = null;
  await assert.rejects(auth.googleLogin(profile, student), { code: 'GOOGLE_ALREADY_LINKED' });
  identity = student;
  assert.deepEqual(await auth.googleLogin(profile), student);
  assert.deepEqual(await auth.googleLogin(profile, student), student);
  await assert.rejects(auth.googleLogin(profile, organizer), { code: 'GOOGLE_ALREADY_LINKED' });
  identity = undefined;
  emailOwner = student;
  await assert.rejects(auth.googleLogin(profile), { code: 'ACCOUNT_EXISTS' });
  emailOwner = undefined;
  writeError = outage;
  await assert.rejects(auth.googleLogin(profile), outage);
  writeError = duplicate;
  await assert.rejects(auth.googleLogin(profile), { code: 'ACCOUNT_EXISTS' });
  await assert.rejects(auth.googleLogin(profile, student), { code: 'ACCOUNT_EXISTS' });
  concurrent = student;
  assert.deepEqual(await auth.googleLogin(profile), student);
});

test('AC-13 AC-16 OAuth attempts and sessions keep browser and token purposes separate', async () => {
  let session;
  let attempt;
  const auth = authService({
    createSession: (hash, id, purpose) => { session = { hash, id, purpose }; },
    sessionUser: (hash, purpose) => hash === session?.hash && purpose === session?.purpose ? student : null,
    deleteSession: hash => { assert.equal(hash, session.hash); session = null; },
    createOAuthAttempt: (state, browser, verifier, linked_session) => { attempt = { state, browser, verifier, linked_session }; },
    takeOAuthAttempt: (state, browser) => attempt.state === state && attempt.browser === browser ? attempt : null
  });
  const web = await auth.newSession(student);
  assert.equal(session.id, student.id);
  assert.equal(session.hash, tokenHash(web));
  assert.deepEqual(auth.sessionUser(web), student);
  assert.equal(auth.sessionUser(web, 'mcp'), null);
  assert.equal(auth.sessionUser(null), null);
  assert.equal(auth.sessionUser('invalid'), null);
  const mcp = await auth.newSession(student, 'mcp');
  assert.deepEqual(auth.sessionUser(mcp, 'mcp'), student);
  auth.revoke(null);
  auth.revoke('invalid');
  auth.revoke(mcp);
  assert.equal(auth.sessionUser(mcp, 'mcp'), null);

  const guest = await auth.startGoogle();
  assert.equal((await auth.finishGoogle(guest.state, guest.browser)).verifier, guest.verifier);
  const linked = await auth.startGoogle(web);
  for (const args of [[null, linked.browser], ['bad', linked.browser], [linked.state, 'bad'],
    [linked.state, guest.browser], [linked.state, linked.browser], [linked.state, linked.browser, mcp]]) {
    await assert.rejects(auth.finishGoogle(...args), { code: 'GOOGLE_STATE_INVALID' });
  }
  assert.equal((await auth.finishGoogle(linked.state, linked.browser, web)).linked_session, tokenHash(web));
});

test('AC-5 AC-6 AC-7 event validation, ownership and capacity checks', async () => {
  const event = { organizer_id: organizer.id };
  let exists = true;
  let references = true;
  const repo = {
    listEvents: () => [event], event: () => exists ? event : null, catalog: () => ({}),
    lockEvent: () => exists ? event : null, countRegistrations: () => 2,
    referencesExist: () => references, createEvent: (id, data) => ({ id, ...data }),
    updateEvent: (id, data) => ({ id, ...data }),
    transaction: callback => callback(repo)
  };
  const events = eventService(repo);
  const input = { title: 'Test event', description: 'Test description', startsAt: future, clubId: 1, venueId: 1, capacity: 2 };
  assert.deepEqual(events.listUpcoming(student), [event]);
  assert.deepEqual(await events.detail(student, 1), event);
  assert.deepEqual(events.catalog(organizer), {});
  assert.throws(() => events.catalog(student), { code: 'FORBIDDEN' });
  assert.equal((await events.create(organizer, input)).id, organizer.id);
  for (const startsAt of [1, 'invalid', '2000-01-01']) {
    await assert.rejects(events.create(organizer, { ...input, startsAt }), { code: 'INVALID_DATE' });
  }
  await assert.rejects(events.create(organizer, { ...input, capacity: 0 }), { code: 'INVALID_INPUT' });
  await assert.rejects(events.update({ ...organizer, id: 99 }, 1, input), { code: 'FORBIDDEN' });
  await assert.rejects(events.update(organizer, 1, { ...input, capacity: 1 }), { code: 'CAPACITY_BELOW_REGISTRATIONS' });
  assert.equal((await events.update(organizer, 1, input)).capacity, 2);
  references = false;
  await assert.rejects(events.create(organizer, input), { code: 'INVALID_CATALOG' });
  exists = false;
  await assert.rejects(events.detail(student, 1), { code: 'EVENT_NOT_FOUND' });
  await assert.rejects(events.update(organizer, 1, input), { code: 'EVENT_NOT_FOUND' });
  assert.throws(() => validId('2147483648'), { code: 'INVALID_INPUT' });
  for (const value of [1, ' ', 'too much']) {
    assert.throws(() => requiredText(value, 'Name', 3), { code: 'INVALID_INPUT' });
  }
});

test('AC-8 AC-10 AC-11 registration handles missing, started and concurrently cancelled records', async () => {
  let event;
  let registration;
  let duplicateRegistration = false;
  let deleted = false;
  const repo = {
    transaction: callback => callback(repo),
    lockEvent: () => event,
    findRegistration: () => duplicateRegistration,
    countRegistrations: () => 0,
    insertRegistration: () => ({ id: 1 }),
    registration: () => registration,
    deleteRegistration: () => deleted,
    listRegistrations: () => registration ? [registration] : []
  };
  const service = registrationService(repo);
  await assert.rejects(service.registerForEvent(student, 1), { code: 'EVENT_NOT_FOUND' });
  event = { starts_at: '2000-01-01', capacity: 1 };
  await assert.rejects(service.registerForEvent(student, 1), { code: 'EVENT_STARTED' });
  event.starts_at = future;
  assert.deepEqual(await service.registerForEvent(student, 1), { id: 1 });
  duplicateRegistration = true;
  await assert.rejects(service.registerForEvent(student, 1), { code: 'ALREADY_REGISTERED' });
  await assert.rejects(service.cancelRegistration(student, 1), { code: 'REGISTRATION_NOT_FOUND' });
  registration = { user_id: student.id, event_id: 1 };
  assert.deepEqual(service.listMine(student), [registration]);
  await assert.rejects(service.cancelRegistration(student, 1), { code: 'REGISTRATION_NOT_FOUND' });
  deleted = true;
  assert.deepEqual(await service.cancelRegistration(student, 1), { id: 1 });
});

test('AC-14 AC-15 descriptions handle notes, invalid output and deadlines', async () => {
  const input = { title: 'Test event', date: future, venue: 'Test hall', notes: ' Test notes ' };
  const client = { suggest: event => event.notes };
  assert.deepEqual(await descriptionService(client).suggest(organizer, input), { suggestion: 'Test notes' });
  for (const value of [null, ' ', 'x'.repeat(1201), '<script>']) {
    const result = await descriptionService({ suggest: () => value }).suggest(organizer, input);
    assert.deepEqual(result, { suggestion: null, message: fallback });
  }
  let signal;
  const service = descriptionService({ suggest(_, value) { signal = value; return new Promise(() => {}); } }, 5);
  assert.deepEqual(await service.suggest(organizer, input), { suggestion: null, message: fallback });
  assert.equal(signal.aborted, true);
});

test('Readiness health checks respond with 200 or a sanitized 503', async t => {
  let healthy = true;
  const http = await httpApp(t, servicesFor({}), undefined, () => {
    if (!healthy) throw outage;
  });
  assert.deepEqual((await http('/health')).body, { status: 'ok', db: 'ok' });
  assert.equal((await http('/health')).status, 200);
  healthy = false;
  const failure = await http('/health');
  assert.equal(failure.status, 503);
  assert.deepEqual(failure.body, { status: 'unavailable', db: 'unavailable' });
});

test('AC-16 MCP database runtime closes its pool and logs a sanitized interruption', async t => {
  const { Pool } = require('pg');
  const { mcpRuntime } = require('../src/services/mcp-runtime');
  const on = t.mock.method(Pool.prototype, 'on');
  const end = t.mock.method(Pool.prototype, 'end');
  const log = t.mock.method(console, 'error', () => {});
  const runtime = mcpRuntime('postgresql://localhost/fixture');
  const listener = on.mock.calls.find(({ arguments: [event] }) => event === 'error');
  assert.ok(listener);
  listener.arguments[1](outage);
  assert.deepEqual(log.mock.calls[0].arguments, ['A PostgreSQL connection was interrupted.']);
  await runtime.close();
  assert.equal(end.mock.callCount(), 1);
});
