const { test } = require('node:test');
const assert = require('node:assert/strict');
const { registrationService } = require('../src/services/registrations');

test('AC-9 AC-25 service refuses a full event before inserting', async () => {
  const service = registrationService({
    transaction: work => work({
      lockEvent: async () => ({ capacity: 1, starts_at: new Date(Date.now() + 60000) }),
      findRegistration: async () => null,
      countRegistrations: async () => 1,
      insertRegistration: () => assert.fail('A full event must receive no insert')
    })
  });
  await assert.rejects(service.registerForEvent({ id: 2, role: 'student' }, 1), { code: 'EVENT_FULL' });
});

test('AC-12 AC-28 service refuses to cancel another student’s registration', async () => {
  const service = registrationService({
    transaction: work => work({
      registration: async () => ({ user_id: 1, event_id: 3 }),
      lockEvent: async () => ({ id: 3 }),
      deleteRegistration: () => assert.fail('A foreign record must not be deleted')
    })
  });
  await assert.rejects(service.cancelRegistration({ id: 2, role: 'student' }, 1), { code: 'FORBIDDEN' });
});
