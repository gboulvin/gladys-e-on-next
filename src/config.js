// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults
// (test/manifest.test.js checks it).
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // Seconds between two refreshes of the E.ON Next data. The data changes a few
  // times a day at most, so a gentle pace spares the online service.
  poll_frequency: 1800,
};

export const MIN_POLL_FREQUENCY = 300;

/**
 * Merge the user config with the defaults and force the types (a form can send
 * numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    account_number: String(raw.account_number ?? '')
      .trim()
      .toUpperCase(),
    poll_frequency:
      Number.isFinite(frequency) && frequency >= MIN_POLL_FREQUENCY
        ? frequency
        : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the credentials needed to reach E.ON Next are filled in. */
export function hasCredentials(config) {
  return config.email !== '' && config.password !== '';
}
