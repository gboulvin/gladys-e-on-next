// -----------------------------------------------------------------------------
// Dashboard widget: the essentials of the E.ON Next account.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './service.js';

const logger = createLogger({ name: 'widgets' });

export const EON_STATUS_WIDGET = 'eon_status';
const ACTIONS = { REFRESH: 'refresh' };

const L = (en, fr, de, es) => ({ en, fr, de, es });

export const WIDGETS = {
  [EON_STATUS_WIDGET]: {
    async get({ service }) {
      logger.debug(`onWidgetGet <- ${EON_STATUS_WIDGET}`);
      const snapshot = service.snapshot;
      if (!snapshot) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: L(
                'Waiting for the first E.ON Next data. Check the credentials in the configuration.',
                'En attente des premières données E.ON Next. Vérifiez les identifiants dans la configuration.',
                'Warten auf die ersten E.ON-Next-Daten. Prüfen Sie die Zugangsdaten in der Konfiguration.',
                'Esperando los primeros datos de E.ON Next. Compruebe las credenciales en la configuración.',
              ),
            },
          ],
        };
      }
      const components = [
        {
          type: 'value',
          label: L('Electricity', 'Électricité', 'Strom', 'Electricidad'),
          icon: 'zap',
          device_feature: service.featureId(FEATURE.ELECTRICITY),
        },
        {
          type: 'value',
          label: L('Balance', 'Solde', 'Kontostand', 'Saldo'),
          icon: 'credit-card',
          device_feature: service.featureId(FEATURE.BALANCE),
        },
      ];
      if (snapshot.ev) {
        components.push({
          type: 'status',
          items: [
            {
              label: L(
                'Next Drive slot',
                'Créneau Next Drive',
                'Next-Drive-Slot',
                'Franja Next Drive',
              ),
              icon: 'battery-charging',
              value: snapshot.ev.slotActive
                ? L('Charging', 'En charge', 'Lädt', 'Cargando')
                : L('Waiting', 'En attente', 'Wartet', 'En espera'),
              color: snapshot.ev.slotActive ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
            },
          ],
        });
      }
      components.push({
        type: 'button',
        label: L('Refresh', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      return { ttl_seconds: 300, components };
    },

    async action({ actionKey, service, config }) {
      logger.info(`onWidgetAction <- ${EON_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh(config);
        return L(
          'Data refreshed.',
          'Données rafraîchies.',
          'Daten aktualisiert.',
          'Datos actualizados.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
