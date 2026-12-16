# E.ON Next

Gladys integration for E.ON Next (United Kingdom): meter readings, account balance and Next Drive EV smart charging, read from the E.ON Next cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **E.ON Next** and click **Install**.

## Configuration

Fill in the **e-mail** and **password** of your E.ON Next online account. The **account number** is optional (the first account is used when empty). The **refresh interval** is 30 minutes by default (5 minutes minimum). Use **Test the connection** to check your details. The integration is cloud only: nothing is installed at home, and your password stays on your Gladys.

## Devices

Once connected, an **E.ON Next <account>** device appears: electricity meter reading (kWh), gas meter reading (kWh), account balance (GBP, negative means credit), whether a Next Drive charging slot is active, and the next slot.

## Scenes and dashboards

**Triggers**: _Next Drive charging slot started_ and _New meter reading_ (filter on electricity or gas). **Action**: _Refresh E.ON Next data_, which returns the readings to the following actions. **Widget**: _E.ON Next_ shows the electricity reading, the balance, the Next Drive slot and a refresh button.

## Limits

E.ON Next has no public documentation: the integration uses the same online API as the E.ON Next app. Fields the service does not provide (no gas, no EV) are simply left empty. Meter readings depend on what E.ON Next publishes, often once a day.

## Help

Open an issue on the repository of the integration.
