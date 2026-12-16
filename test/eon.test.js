import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EonError, createClient, parseSnapshot } from '../src/eon.js';
import { SNAPSHOT_DATA } from './fixtures.js';
import { hasCredentials, normalizeConfig } from '../src/config.js';

const NOW = new Date('2026-01-01T12:00:00Z');

function fakeFetch(answers) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push(JSON.parse(init.body));
    const answer = answers.shift();
    return {
      ok: answer.status === undefined,
      status: answer.status ?? 200,
      json: async () => answer.body,
    };
  };
  return { impl, calls };
}

test('normalizeConfig trims, upper-cases and bounds the values', () => {
  const config = normalizeConfig({
    email: ' a@b.c ',
    password: 'p',
    account_number: ' a-1 ',
    poll_frequency: '10',
  });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.account_number, 'A-1');
  assert.equal(config.poll_frequency, 1800, 'below the minimum falls back to the default');
  assert.equal(hasCredentials(config), true);
  assert.equal(hasCredentials(normalizeConfig()), false);
});

test('parseSnapshot reads meters, balance (pence to pounds) and the charging slots', () => {
  const s = parseSnapshot(SNAPSHOT_DATA, NOW);
  assert.equal(s.accountNumber, 'A-1234ABCD');
  assert.equal(s.balance, -12.5);
  assert.equal(s.electricity.kwh, 4321.5);
  assert.equal(s.gas, null);
  assert.equal(s.ev.slotActive, true);
  assert.equal(s.ev.nextStart, '2026-01-02T01:00:00.000Z');
});

test('parseSnapshot tolerates an account without gas nor EV', () => {
  const s = parseSnapshot({ account: { number: 'A-1' } }, NOW);
  assert.equal(s.ev, null);
  assert.equal(s.electricity, null);
  assert.equal(s.balance, null);
});

test('the client logs in, then fetches the snapshot of the first account', async () => {
  const { impl, calls } = fakeFetch([
    { body: { data: { obtainKrakenToken: { token: 'T' } } } },
    { body: { data: { viewer: { accounts: [{ number: 'A-1234ABCD' }] } } } },
    { body: { data: SNAPSHOT_DATA } },
  ]);
  const client = createClient({ fetchImpl: impl });
  const snapshot = await client.fetchSnapshot(
    normalizeConfig({ email: 'a@b.c', password: 'p' }),
    NOW,
  );
  assert.equal(snapshot.accountNumber, 'A-1234ABCD');
  assert.equal(calls.length, 3);
});

test('the client logs in again when the token is refused', async () => {
  const { impl, calls } = fakeFetch([
    { body: { data: { obtainKrakenToken: { token: 'T1' } } } },
    { status: 401, body: {} },
    { body: { data: { obtainKrakenToken: { token: 'T2' } } } },
    { body: { data: SNAPSHOT_DATA } },
  ]);
  const client = createClient({ fetchImpl: impl });
  const config = normalizeConfig({ email: 'a@b.c', password: 'p', account_number: 'A-1234ABCD' });
  const snapshot = await client.fetchSnapshot(config, NOW);
  assert.equal(snapshot.balance, -12.5);
  assert.equal(calls.length, 4);
});

test('a refused login throws an auth error that never leaks the password', async () => {
  const { impl } = fakeFetch([{ body: { errors: [{ message: 'Invalid credentials' }] } }]);
  const client = createClient({ fetchImpl: impl });
  await assert.rejects(
    client.fetchSnapshot(normalizeConfig({ email: 'a@b.c', password: 'secret-pw' })),
    (err) => err instanceof EonError && err.auth && !err.message.includes('secret-pw'),
  );
});
