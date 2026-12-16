# E.ON Next

Gladys-Integration für E.ON Next (Vereinigtes Königreich): Zählerstände, Kontostand und intelligentes Laden von Elektroautos mit Next Drive, gelesen aus der E.ON-Next-Cloud.

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **E.ON Next** und klicken Sie auf **Installieren**.

## Konfiguration

Geben Sie **E-Mail** und **Passwort** Ihres E.ON-Next-Online-Kontos ein. Die **Kontonummer** ist optional (bei leerem Feld wird das erste Konto verwendet). Das **Aktualisierungsintervall** beträgt standardmäßig 30 Minuten (mindestens 5 Minuten). **Verbindung testen** prüft Ihre Angaben. Die Integration nutzt nur die Cloud: zu Hause wird nichts installiert, und Ihr Passwort bleibt auf Ihrem Gladys.

## Geräte

Nach der Verbindung erscheint ein Gerät **E.ON Next <Konto>**: Stromzählerstand (kWh), Gaszählerstand (kWh), Kontostand (GBP, negativ = Guthaben), ob ein Next-Drive-Ladeslot aktiv ist, und der nächste Slot.

## Szenen und Dashboards

**Auslöser**: _Next-Drive-Ladeslot gestartet_ und _Neuer Zählerstand_ (Filter Strom oder Gas). **Aktion**: _E.ON-Next-Daten aktualisieren_, die die Werte an die folgenden Aktionen weitergibt. **Widget**: _E.ON Next_ zeigt Stromzählerstand, Kontostand, Next-Drive-Slot und eine Schaltfläche zum Aktualisieren.

## Grenzen

E.ON Next hat keine öffentliche Dokumentation: Die Integration nutzt dieselbe Online-API wie die E.ON-Next-App. Fehlende Daten (kein Gas, kein Fahrzeug) bleiben leer. Die Zählerstände hängen davon ab, was E.ON Next veröffentlicht, oft einmal täglich.

## Hilfe

Öffnen Sie ein Issue im Repository der Integration.
