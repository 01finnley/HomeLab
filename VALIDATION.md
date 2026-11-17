# Validierung · Version 0.2

Geprüft am 13. Oktober 2026 auf macOS mit Node.js v25.2.1. Ziel: Node.js 22 oder neuer auf dem Mac mini M1. Keine npm-Laufzeitabhängigkeiten und kein Build nötig.

## Automatische Prüfungen

**16 Tests bestanden**, keine Fehler. Alle zehn Tests aus Version 0.1 bleiben enthalten; sechs Prüfungen ergänzen das neue Verhalten.

- CIDR-Grenzen, gemappte IPv4-Adressen, Abweisung fremder IPv6-Adressen.
- Geschützte Konfiguration, Sonderzeichen im Passwort, Secret-Datei-Verwendung.
- Sensormesswerte, fehlende Werte und kritischer Sensorstatus.
- Host-Allowlist, Origin-/Fetch-Metadata-Prüfung, CSRF und kein Zugriff auf private Assets.
- Lesemodus, separate Hard-Power-Sperre, feste Aktionsliste und validierte Zielpfade.
- Zielgebundene Bestätigung, korrekte Phrase, einmalige Nutzung, Audit und Cooldown.
- Zusammenführung paralleler Statusabfragen und unabhängige Integrationsergebnisse.
- Fake-ipmitool für Status, Sensoren, Systemereignisse, Controller-Infos und Soft-Shutdown.
- Keine Shell-Ausführung; Passwort nur in der Kindprozess-Umgebung; Befehls-Timeout.
- Proxmox-Token-Header, Gast-Aktionspfad, TLS-Prüfung und bereinigte Fehlermeldungen.
- Gastkonfiguration schließt Cloud-Init-Passwort, SSH-Schlüssel, freie Argumente und unbekannte Felder aus.
- Service-URLs erlauben private HTTP(S)-Ziele und weisen URL-Zugangsdaten, Query-Strings sowie andere Protokolle zurück.
- Gast-Details: parallele Abfragen zusammengeführt, Ziel validiert, Cache nach Aktion verworfen.
- Fehler einzelner Zusatzabfragen erhalten den Basisstatus; Konfiguration, Snapshots und Netzwerkinfos werden gezielt ausgewählt.
- Diagnose-Export enthält Statusdaten, keine Dashboard-Secrets und keinen CSRF-Token; private Dateien bleiben unzugänglich.
- Manifest und alle deklarieren App-Icons werden erfolgreich mit passenden Inhaltstypen geliefert.

`npm run check`: sämtliche Server-, Browser- und Skript-JavaScript-Dateien auf Syntax geprüft. `zsh -n`: beide Mac-Startskripte geprüft. LaunchAgent-XML gelesen und validiert.

## Browserprüfung mit simulierten Geräten

- Schwarze Desktop-Oberfläche mit Übersicht, Hardware und Dienste-Bereich.
- VM-Details durch Klick auf Dienst geöffnet. Ressourcen, CPU-Stundenverlauf, Netzwerkinformationen und Konfiguration sichtbar.
- Snapshot- und Konsolen-Tabs geprüft. Konsole in der Demo bewusst nicht verbunden; die echte Variante öffnet Proxmox mit Gastparametern.
- Suche nach „Home“ liefert passende Ergebnisse. Favorit gespeichert, Favoritenfilter verwendet und Speicherung nach Neuladen erhalten.
- Sortierung nach CPU-Auslastung geprüft.
- Direkter Gast-Link (`#guest/pve/qemu/100`) stellt die Detailansicht nach Neuladen wieder her.
- Bestätigter simulierter Gast-Shutdown aus dem geöffneten Detailfenster: Status wechselt zu gestoppt, Start wird verfügbar und Shutdown/Reboot werden deaktiviert; Proxmox-Auftrag erfolgreich abgeschlossen.
- Handy: 390 × 844. Dienste und Detailfenster bedienbar; Dokumentbreite entspricht Viewportbreite ohne horizontalen Überlauf.
- iPad: 768 × 1024. Detailfenster vollständig innerhalb des Viewports; Dialoginhalt und Dialogbreite identisch, kein horizontaler Überlauf.
- Backend absichtlich gestoppt: letzte Detailwerte werden als veraltet markiert und alle Gast-Power-Buttons deaktiviert. Nach Backend-Neustart/Neuladen wieder nutzbar.
- Keine unerklärten Browserfehler in der geprüften Sitzung. Erwartete Netzwerkfehler beim absichtlichen Ausfall wurden separat getestet.

Screenshots der neuen Oberfläche wurden als separate Lieferdateien gespeichert. Alle Vorgänge nutzten die Demo; es wurden keine realen Serveraktionen ausgeführt.

## Grenzen

Die bestehende reale Verbindung wurde vom Benutzer in Version 0.1 eingerichtet. Für diese Entwicklung lagen keine Zugangsdaten vor; reale Sensorverfügbarkeit, Token-ACLs, Guest Agent, TLS/IP-SAN, Web-Konsolen-Login und ACPI-/Gast-Shutdown konnten nicht auf dessen Hardware getestet werden. Die Konsolen-URL folgt der Proxmox-Oberfläche; ein erfolgreicher interaktiver Konsolenbetrieb muss nach dem Umstieg mit dem eigenen Proxmox-Benutzer geprüft werden.

Keine physische iPhone-/iPad-Safari-Sitzung, keine PWA-Installation auf Geräten, kein Dauertest und kein unabhängiger Security-Audit. Manifest/Icons sind enthalten; die Installationsmöglichkeiten hängen von Browser und HTTPS/Loopback ab. Keine Offline-Steuerung und kein Service Worker.

Die ZIP enthält weder `.env`, echte Zugangsdaten, `services.json`, CA-Dateien noch Audit-/Testlogs. `.env.example` und `services.example.json` sind Vorlagen. Die LaunchAgent-Vorlage wird nicht automatisch installiert.
