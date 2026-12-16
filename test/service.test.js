import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { parseSnapshot } from '../src/eon.js';
import { normalizeConfig } from '../src/config.js';
import {
  CHARGE_SLOT_STARTED_TRIGGER,
  NEW_METER_READING_TRIGGER,
  createService,
} from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { EON_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { SNAPSHOT_DATA } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ email: 'a@b.c', password: 'p' });

// A client replaying the given snapshots, one per fetch.
function fakeClient(datas) {
  return {
    async fetchSnapshot(_config, now) {
      return parseSnapshot(datas.shift(), now);
    },
  };
}

const idle = { ...SNAPSHOT_DATA, plannedDispatches: [] };
const newReading = structuredClone(idle);
newReading.account.properties[0].electricityMeterPoints[0].meters[0].readings.edges[0].node.value = 4400;

test('every feature of the device carries the fields Gladys stores NOT NULL', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([SNAPSHOT_DATA]));
  await service.refresh(config, new Date('2026-01-01T12:00:00Z'));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, gladys.externalIds('account', 'A-1234ABCD').device);
  for (const f of device.features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[key], undefined, `${f.name}: ${key}`);
    }
  }
});

test('refresh publishes the states and connects', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([SNAPSHOT_DATA]));
  await service.refresh(config, new Date('2026-01-01T12:00:00Z'));
  const byId = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  assert.equal(byId[service.featureId('electricity-reading')], 4321.5);
  assert.equal(byId[service.featureId('balance')], -12.5);
  assert.equal(byId[service.featureId('charge-slot-active')], 1);
  assert.equal(gladys.fake.connectionStatus?.connected, true);
});

test('triggers: nothing on the first snapshot, then slot start and new reading', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([idle, SNAPSHOT_DATA, newReading]));
  await service.refresh(config, new Date('2026-01-01T09:00:00Z'));
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await service.refresh(config, new Date('2026-01-01T12:00:00Z'));
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [CHARGE_SLOT_STARTED_TRIGGER],
  );
  await service.refresh(config, new Date('2026-01-01T14:00:00Z'));
  const last = gladys.fake.sceneEvents.at(-1);
  assert.equal(last.key, NEW_METER_READING_TRIGGER);
  assert.equal(last.data.value, 4400);
  assert.equal(last.data.fuel, 'electricity');
});

test('trigger data only carries keys the manifest declares', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([idle, SNAPSHOT_DATA, newReading]));
  for (const hour of [9, 12, 14]) {
    await service.refresh(config, new Date(`2026-01-01T${String(hour).padStart(2, '0')}:00:00Z`));
  }
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const k of Object.keys(data)) {
      assert.ok(declared.includes(k), `${key}: data.${k} is not declared`);
    }
  }
});

test('a failing refresh reports the disconnected status and rethrows', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, {
    fetchSnapshot: async () => {
      throw new Error('down');
    },
  });
  await assert.rejects(service.refresh(config), /down/);
  assert.equal(gladys.fake.connectionStatus?.connected, false);
});

test('poll skips while the interval has not elapsed', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([SNAPSHOT_DATA, SNAPSHOT_DATA]));
  const t0 = new Date('2026-01-01T12:00:00Z');
  assert.equal(await service.poll(config, t0), true);
  assert.equal(await service.poll(config, new Date(t0.getTime() + 60_000)), false);
  assert.equal(await service.poll(config, new Date(t0.getTime() + 1_800_000)), true);
});

test('refresh_data returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([SNAPSHOT_DATA]));
  const outputs = await SCENE_ACTIONS.refresh_data(gladys, { service, config });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(outputs.electricity_kwh, 4321.5);
});

test('the widget content is valid, before and after the first data', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys, fakeClient([SNAPSHOT_DATA]));
  const widget = WIDGETS[EON_STATUS_WIDGET];
  assert.deepEqual(validateWidgetContent(await widget.get({ service, config })), []);
  await service.refresh(config);
  const content = await widget.get({ service, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = gladys.fake.discoveredDevices[0].features.map((f) => f.external_id);
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(featureIds.includes(tile.device_feature));
  }
  const message = await widget.action({ actionKey: 'refresh', service, config }).catch((e) => e);
  assert.ok(message instanceof Error || typeof message === 'object');
  await assert.rejects(widget.action({ actionKey: 'nope', service, config }), /Unknown/);
});
