## LeonCode Scheduler Card 4.1.0

Erste LeonCode-Version auf Basis von scheduler-card 4.0.19.

- Räume automatisch anzeigen, zum Beispiel **Bad · Thermostat**, auch bei Better Thermostat mit Bereichszuordnung am Gerät.
- Einheitliche Namen in Übersicht, Editor, Entitätsauswahl, ausgewählten Chips und Bedingungen.
- Eigene Namen behalten Vorrang; Bereichsänderungen und Umbenennungen aktualisieren die Anzeige.
- Reparierter TypeScript-Build, Regressionstests und automatisierte HACS-Releases.

**Installation:** `https://github.com/leoncode-hacs/scheduler-card` in HACS als benutzerdefiniertes Repository vom Typ **Dashboard/Lovelace** hinzufügen und **LeonCode Scheduler Card** installieren.

**Wechsel vom Original:** Zuerst die originale Scheduler Card in HACS deinstallieren, dann diesen Fork installieren. Beide verwenden denselben Installationsordner und dürfen nicht parallel installiert sein. Die Scheduler-Integration, Zeitpläne und das Karten-YAML bleiben erhalten. Danach das Frontend vollständig neu laden.

Weitere Versionen werden über HACS als Updates angeboten. Home Assistant 2026.6.0 oder neuer erforderlich.

Build, TypeScript-Prüfung und automatisierte Tests sind Teil des Release-Prozesses. Die erste Installation und Darstellung in der realen Home-Assistant-Oberfläche müssen anschließend geprüft werden.
