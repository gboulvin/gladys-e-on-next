// -----------------------------------------------------------------------------
// The E.ON Next service: owns the latest snapshot, builds the Gladys device
// from it, publishes the states and fires the scene triggers on changes.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';

const logger = createLogger({ name: 'eon-next' });

const DEVICE_TYPE = 'account';

// Feature keys are stored by Gladys: never rename them.
export const FEATURE = {
  ELECTRICITY: 'electricity-reading',
  GAS: 'gas-reading',
  BALANCE: 'balance',
  SLOT_ACTIVE: 'charge-slot-active',
  NEXT_SLOT: 'next-charge-slot',
};

// Scene trigger keys, declared in the manifest `scene_triggers`.
export const CHARGE_SLOT_STARTED_TRIGGER = 'charge_slot_started';
export const NEW_METER_READING_TRIGGER = 'new_meter_reading';
export const SCENE_TRIGGER_KEYS = [CHARGE_SLOT_STARTED_TRIGGER, NEW_METER_READING_TRIGGER];

const feature = (ids, key, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

export function createService(gladys, client) {
  let snapshot = null;
  let lastError = null;
  let lastRefresh = 0;

  const service = {
    get snapshot() {
      return snapshot;
    },
    get lastError() {
      return lastError;
    },

    /** The device of the account, or null while the account number is unknown. */
    buildDevice() {
      if (!snapshot?.accountNumber) {
        return null;
      }
      const ids = gladys.externalIds(DEVICE_TYPE, snapshot.accountNumber);
      const { ENERGY_SENSOR, CURRENCY, ELECTRICAL_VEHICLE_CHARGE, TEXT } = DEVICE_FEATURE_TYPES;
      const C = DEVICE_FEATURE_CATEGORIES;
      return {
        name: `E.ON Next ${snapshot.accountNumber}`,
        external_id: ids.device,
        should_poll: true,
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features: [
          feature(
            ids,
            FEATURE.ELECTRICITY,
            'Electricity meter',
            C.ENERGY_SENSOR,
            ENERGY_SENSOR.INDEX,
            {
              unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
              max: 10_000_000,
            },
          ),
          feature(ids, FEATURE.GAS, 'Gas meter', C.ENERGY_SENSOR, ENERGY_SENSOR.INDEX, {
            unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
            max: 10_000_000,
          }),
          feature(ids, FEATURE.BALANCE, 'Account balance', C.CURRENCY, CURRENCY.DECIMAL, {
            unit: DEVICE_FEATURE_UNITS.POUND_STERLING,
            min: -100_000,
            max: 100_000,
          }),
          feature(
            ids,
            FEATURE.SLOT_ACTIVE,
            'Next Drive charging slot active',
            C.ELECTRICAL_VEHICLE_CHARGE,
            ELECTRICAL_VEHICLE_CHARGE.CHARGE_ON,
            { max: 1 },
          ),
          feature(ids, FEATURE.NEXT_SLOT, 'Next Drive next slot', C.TEXT, TEXT.TEXT),
        ],
      };
    },

    /** External id of a feature of the account, null before the first snapshot. */
    featureId(key) {
      return snapshot?.accountNumber
        ? gladys.externalIds(DEVICE_TYPE, snapshot.accountNumber).feature(key)
        : null;
    },

    deviceExternalId() {
      return snapshot?.accountNumber
        ? gladys.externalIds(DEVICE_TYPE, snapshot.accountNumber).device
        : null;
    },

    /**
     * Fetch a fresh snapshot, publish the states and fire the triggers.
     * Resolves the snapshot; throws when E.ON Next cannot be reached.
     */
    async refresh(config, now = new Date()) {
      if (!hasCredentials(config)) {
        throw new Error('Missing E.ON Next credentials');
      }
      const previous = snapshot;
      let next;
      try {
        next = await client.fetchSnapshot(config, now);
      } catch (err) {
        lastError = err;
        await gladys.setConnectionStatus(false, {
          en: 'E.ON Next is unreachable or the credentials are refused.',
          fr: 'E.ON Next est injoignable ou les identifiants sont refusés.',
          de: 'E.ON Next ist nicht erreichbar oder die Zugangsdaten wurden abgelehnt.',
          es: 'E.ON Next no responde o las credenciales fueron rechazadas.',
        });
        throw err;
      }
      lastError = null;
      snapshot = next;
      lastRefresh = now.getTime();
      await gladys.setConnectionStatus(true);
      // The device only exists once the account number is known.
      if (!previous) {
        await gladys.publishDiscoveredDevices([service.buildDevice()].filter(Boolean));
      }
      await service.publishStates(next);
      await service.fireTriggers(previous, next);
      return next;
    },

    async publishStates(s) {
      const states = [];
      const add = (key, value) => {
        if (value !== null && value !== undefined) {
          // A text feature takes `text`, a numeric one `state`.
          const payload = typeof value === 'string' ? { text: value } : { state: value };
          states.push({ device_feature_external_id: service.featureId(key), ...payload });
        }
      };
      add(FEATURE.ELECTRICITY, s.electricity?.kwh);
      add(FEATURE.GAS, s.gas?.kwh);
      add(FEATURE.BALANCE, s.balance);
      if (s.ev) {
        add(FEATURE.SLOT_ACTIVE, s.ev.slotActive ? 1 : 0);
        add(FEATURE.NEXT_SLOT, s.ev.nextStart ? `${s.ev.nextStart} → ${s.ev.nextEnd}` : '-');
      }
      if (states.length > 0) {
        await gladys.publishStates(states);
      }
    },

    async fireTriggers(previous, current) {
      // Nothing fires on the very first snapshot: it is not a change.
      if (!previous) {
        return;
      }
      const device = service.deviceExternalId();
      if (current.ev?.slotActive && !previous.ev?.slotActive) {
        await gladys.publishSceneEvent(CHARGE_SLOT_STARTED_TRIGGER, {
          device,
          end: current.ev.slotEnd,
        });
      }
      for (const fuel of ['electricity', 'gas']) {
        const before = previous[fuel]?.kwh;
        const after = current[fuel]?.kwh;
        if (after !== undefined && after !== before && current[fuel]) {
          await gladys.publishSceneEvent(NEW_METER_READING_TRIGGER, {
            device,
            fuel,
            value: after,
          });
        }
      }
    },

    /** Poll tick: refresh only when the user's interval has elapsed. */
    async poll(config, now = new Date()) {
      if (!hasCredentials(config)) {
        return false;
      }
      if (lastRefresh && now.getTime() - lastRefresh < config.poll_frequency * 1000 - 30_000) {
        logger.debug('poll skipped (not due)');
        return false;
      }
      try {
        await service.refresh(config, now);
      } catch (err) {
        logger.warn(`refresh failed: ${err.message}`);
      }
      return true;
    },
  };
  return service;
}
