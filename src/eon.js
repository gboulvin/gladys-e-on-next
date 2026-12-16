// -----------------------------------------------------------------------------
// E.ON Next cloud client.
//
// E.ON Next runs on the Kraken platform: one GraphQL endpoint, a token obtained
// with the account e-mail and password. This module only talks to that API and
// turns the answer into a small, stable "snapshot" the rest of the code uses.
// `fetch` is injected so the tests never touch the network.
// -----------------------------------------------------------------------------

export const API_URL = 'https://api.eonnext-kraken.tech/v1/graphql/';

const LOGIN = `mutation Login($email: String!, $password: String!) {
  obtainKrakenToken(input: { email: $email, password: $password }) { token }
}`;

const ACCOUNTS = `query { viewer { accounts { number } } }`;

const SNAPSHOT = `query Snapshot($account: String!) {
  account(accountNumber: $account) {
    number
    balance
    properties {
      electricityMeterPoints {
        meters { serialNumber readings(first: 1) { edges { node { value readAt } } } }
      }
      gasMeterPoints {
        meters { serialNumber readings(first: 1) { edges { node { value readAt } } } }
      }
    }
  }
  devices(accountNumber: $account) { id name status { current } }
  plannedDispatches(accountNumber: $account) { start end }
}`;

export class EonError extends Error {
  constructor(message, { auth = false } = {}) {
    super(message);
    this.name = 'EonError';
    this.auth = auth;
  }
}

// Latest reading of the first meter that has one.
function latestReading(meterPoints) {
  for (const point of meterPoints ?? []) {
    for (const meter of point?.meters ?? []) {
      const node = meter?.readings?.edges?.[0]?.node;
      const value = Number(node?.value);
      if (node && Number.isFinite(value)) {
        return { serial: meter.serialNumber ?? null, kwh: value, readAt: node.readAt ?? null };
      }
    }
  }
  return null;
}

/**
 * Turn the raw GraphQL answer into the snapshot used by the integration.
 * Missing parts (no gas, no EV) simply come out as null: never an error.
 */
export function parseSnapshot(data, now = new Date()) {
  const account = data?.account ?? {};
  const properties = account.properties ?? [];
  const balance = Number(account.balance);
  const dispatches = (data?.plannedDispatches ?? [])
    .map((d) => ({ start: new Date(d?.start), end: new Date(d?.end) }))
    .filter((d) => !Number.isNaN(d.start.getTime()) && !Number.isNaN(d.end.getTime()))
    .sort((a, b) => a.start - b.start);
  const current = dispatches.find((d) => d.start <= now && now < d.end) ?? null;
  const next = dispatches.find((d) => d.start > now) ?? null;
  const device = (data?.devices ?? [])[0] ?? null;
  return {
    accountNumber: account.number ?? null,
    // Kraken gives the balance in pence (negative = credit).
    balance: Number.isFinite(balance) ? balance / 100 : null,
    electricity: latestReading(properties.flatMap((p) => p?.electricityMeterPoints ?? [])),
    gas: latestReading(properties.flatMap((p) => p?.gasMeterPoints ?? [])),
    ev: device
      ? {
          name: device.name ?? null,
          status: device.status?.current ?? null,
          slotActive: current !== null,
          slotEnd: current ? current.end.toISOString() : null,
          nextStart: next ? next.start.toISOString() : null,
          nextEnd: next ? next.end.toISOString() : null,
        }
      : null,
    fetchedAt: now.toISOString(),
  };
}

export function createClient({ fetchImpl = globalThis.fetch, apiUrl = API_URL } = {}) {
  let token = null;

  async function graphql(query, variables, { authenticated = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (authenticated && token) {
      headers.Authorization = token;
    }
    const response = await fetchImpl(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      throw new EonError(`E.ON Next answered HTTP ${response.status}`, {
        auth: response.status === 401 || response.status === 403,
      });
    }
    const body = await response.json();
    if (body.errors?.length) {
      // Never put the variables (password) in the message.
      throw new EonError(String(body.errors[0]?.message ?? 'GraphQL error'), {
        auth: /auth|token|credential|password/i.test(String(body.errors[0]?.message)),
      });
    }
    return body.data;
  }

  async function login({ email, password }) {
    const data = await graphql(LOGIN, { email, password }, { authenticated: false });
    token = data?.obtainKrakenToken?.token ?? null;
    if (!token) {
      throw new EonError('No token returned by E.ON Next', { auth: true });
    }
  }

  return {
    login,
    /** Fetch a fresh snapshot, logging in again when the token is missing or refused. */
    async fetchSnapshot(config, now = new Date()) {
      const run = async () => {
        let accountNumber = config.account_number;
        if (!accountNumber) {
          const accounts = (await graphql(ACCOUNTS, {})).viewer?.accounts ?? [];
          accountNumber = accounts[0]?.number;
          if (!accountNumber) {
            throw new EonError('No E.ON Next account found for this login');
          }
        }
        return parseSnapshot(await graphql(SNAPSHOT, { account: accountNumber }), now);
      };
      if (!token) {
        await login(config);
      }
      try {
        return await run();
      } catch (err) {
        if (!(err instanceof EonError) || !err.auth) {
          throw err;
        }
        await login(config);
        return run();
      }
    },
  };
}
