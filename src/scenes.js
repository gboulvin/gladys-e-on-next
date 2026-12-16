// Scene actions, declared in the manifest `scene_actions`. Triggers are fired by
// the service (src/service.js).

export const SCENE_ACTIONS = {
  // Refresh the E.ON Next data now and hand the readings to the next actions.
  async refresh_data(gladys, { service, config }) {
    const snapshot = await service.refresh(config);
    return {
      electricity_kwh: snapshot.electricity?.kwh ?? 0,
      gas_kwh: snapshot.gas?.kwh ?? 0,
      charge_slot_active: Boolean(snapshot.ev?.slotActive),
    };
  },
};
