import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeHtml, registrationHandler } from '../supabase/functions/send-registration-email/handler.mjs';

const clubId = 'd78ff3b2-f6da-4f14-bb61-2af82b7442d9';
const submission = {
  first_name: ' Synthetic ', email: ' TEST@example.invalid ', phone: '+62 (812) 3456-7890',
  club_id: clubId.toUpperCase(), source: 'free_trial',
};
const endpoint = 'http://localhost/registration';
const request = (body, raw = false) => new Request(endpoint, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: raw ? body : JSON.stringify(body),
});

test('intake normalizes data and acknowledges persistence even when notification fails', async () => {
  let recorded;
  let notifications = 0;
  const logs = [];
  const handler = registrationHandler({
    record: async payload => { recorded = payload; return true; },
    notify: async () => { notifications += 1; throw new Error('sensitive provider error'); },
    report: message => logs.push(message),
  });
  const response = await handler(request(submission));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(notifications, 1);
  assert.deepEqual(recorded, {
    p_first_name: 'Synthetic', p_last_name: null, p_email: 'test@example.invalid',
    p_phone: '+6281234567890', p_club_id: clubId, p_source: 'free_trial',
  });
  assert.deepEqual(logs, ['Registration notification failed']);
  assert.equal(escapeHtml('<b>&"\''), '&lt;b&gt;&amp;&quot;&#39;');
});

test('duplicate success does not notify, and failed or ambiguous persistence does not acknowledge', async () => {
  let mode = 'duplicate';
  const handler = registrationHandler({
    record: async () => {
      if (mode === 'failure') throw new Error('sensitive payload');
      if (mode === 'foreign-key') throw Object.assign(new Error('private database details'), { code: '23503' });
      return mode === 'duplicate' ? false : null;
    },
    notify: () => assert.fail('Must not notify'),
    report: () => {},
  });
  assert.deepEqual(await (await handler(request(submission))).json(), { success: true });
  for (const [scenario, status] of [['failure', 503], ['foreign-key', 400], ['ambiguous', 503]]) {
    mode = scenario;
    const response = await handler(request(submission));
    assert.equal(response.status, status);
    assert.doesNotMatch(await response.text(), /success|sensitive|private database/);
  }
});

test('public endpoint enforces request shape and size before persistence', async () => {
  const handler = registrationHandler({
    record: () => assert.fail('Must not persist'), notify: () => assert.fail('Must not notify'), report: () => {},
  });
  for (const body of [null, [], { ...submission, first_name: ' ' }, { ...submission, source: 'other' },
    { ...submission, email: 'unsafe@example.invalid,other@example.invalid' },
    { ...submission, club_id: 'bad' }, { ...submission, phone: 'not a phone' }]) {
    assert.equal((await handler(request(body))).status, 400);
  }
  assert.equal((await handler(request('{', true))).status, 400);
  assert.equal((await handler(request('x'.repeat(5000), true))).status, 413);
  assert.equal((await handler(new Request(endpoint, { method: 'OPTIONS' }))).status, 204);
  assert.equal((await handler(new Request(endpoint))).status, 405);
  assert.equal((await handler(new Request(endpoint, { method: 'POST', body: '{}' }))).status, 415);
});

test('intake acknowledges saved registrations with notifications disabled', async () => {
  const handler = registrationHandler({
    record: async () => true,
    report: () => assert.fail('Disabled notifications must not log an error'),
  });
  const response = await handler(request(submission));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
});

test('database quota returns 429 without notification or success acknowledgment', async () => {
  const handler = registrationHandler({
    record: async () => { throw Object.assign(new Error('internal detail'), { code: 'PT429' }); },
    notify: () => assert.fail('Rate-limited request must not send email'),
    report: () => assert.fail('Expected rate limits must not log errors'),
  });
  const response = await handler(request(submission));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '900');
  assert.deepEqual(await response.json(), { error: 'Registration rate limit reached' });
});
