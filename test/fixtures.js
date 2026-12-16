export const SNAPSHOT_DATA = {
  account: {
    number: 'A-1234ABCD',
    balance: -1250,
    properties: [
      {
        electricityMeterPoints: [
          {
            meters: [
              {
                serialNumber: 'E1',
                readings: { edges: [{ node: { value: '4321.5', readAt: 'x' } }] },
              },
            ],
          },
        ],
        gasMeterPoints: [],
      },
    ],
  },
  devices: [{ id: 'd1', name: 'My EV', status: { current: 'LIVE' } }],
  plannedDispatches: [
    { start: '2026-01-01T11:00:00Z', end: '2026-01-01T13:00:00Z' },
    { start: '2026-01-02T01:00:00Z', end: '2026-01-02T03:00:00Z' },
  ],
};
