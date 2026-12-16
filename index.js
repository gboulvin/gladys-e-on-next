// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. The logic lives in src/.
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { createClient } from './src/eon.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { createService } from './src/service.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys, createClient());

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const MISSING_CREDENTIALS = {
  en: 'Fill in the E.ON Next e-mail and password.',
  fr: "Renseignez l'e-mail et le mot de passe E.ON Next.",
  de: 'Geben Sie E-Mail und Passwort von E.ON Next ein.',
  es: 'Introduzca el correo y la contraseña de E.ON Next.',
};

// Load the data once, report the status, then let the widgets know.
async function start() {
  if (!hasCredentials(config)) {
    await gladys.setConnectionStatus(false, MISSING_CREDENTIALS);
    return;
  }
  try {
    await service.refresh(config);
  } catch (err) {
    // refresh() already reported the disconnected status.
    logger.error(`E.ON Next refresh failed: ${err.message}`);
  }
  refreshWidgets(gladys);
}

gladys.onScanRequest(async () => {
  const device = service.buildDevice();
  await gladys.publishDiscoveredDevices(device ? [device] : []);
});

gladys.onPoll(async () => {
  await service.poll(config);
});

// Manifest action: the "Test the connection" button.
gladys.onAction('test_connection', async () => {
  if (!hasCredentials(config)) {
    return MISSING_CREDENTIALS;
  }
  try {
    const snapshot = await service.refresh(config);
    return {
      en: `Connected to account ${snapshot.accountNumber}.`,
      fr: `Connecté au compte ${snapshot.accountNumber}.`,
      de: `Mit Konto ${snapshot.accountNumber} verbunden.`,
      es: `Conectado a la cuenta ${snapshot.accountNumber}.`,
    };
  } catch {
    return {
      en: 'Connection failed: check the e-mail, the password and the account number.',
      fr: 'Connexion impossible : vérifiez l’e-mail, le mot de passe et le numéro de compte.',
      de: 'Verbindung fehlgeschlagen: Prüfen Sie E-Mail, Passwort und Kontonummer.',
      es: 'Conexión fallida: compruebe el correo, la contraseña y el número de cuenta.',
    };
  }
});

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, () => handler(gladys, { service, config }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, () => widget.get({ service, config }));
  gladys.onWidgetAction(key, (actionKey) => widget.action({ actionKey, service, config }));
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await start();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await start();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => logger.info(`Received ${signal} -> graceful shutdown`));

logger.info('Starting the E.ON Next integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
