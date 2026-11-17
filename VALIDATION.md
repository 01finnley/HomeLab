# Validierung · Version 0.1

Geprüft am 13. Oktober 2026. Ausführungsumgebung: macOS, Node.js v25.2.1; Zielanforderung Node.js 22 oder neuer. Kein npm-Installationsschritt und keine Laufzeitabhängigkeiten.

## Automatisiert

`npm test`: **10 Tests bestanden**, keine Fehler.

- Private CIDR-Grenzen, gemappte IPv4 und Abweisung fremder IPv6-Adressen.
- Schutz der Konfigurationsdatei und unveränderte Sonderzeichen im Passwort.
- Sensorwerte, fehlende Messwerte und kritischer Sensorstatus.
- Host-Allowlist gegen DNS-Rebinding, Origin/Fetch-Metadata, CSRF und fehlende Assets/Traversal.
- Lesemodus, harte Power-Sperre und Ablehnung nicht erlaubter Aktionen/Pfade.
- Zielbindung und Bestätigungsphrase, einmalige Nutzung, Audit und Aktions-Cooldown.
- Zusammenführung paralleler Statusabfragen und unabhängige Fehlerbehandlung beider Dienste.
- Fake-ipmitool mit vollständigem Status-/Sensor-/Event-/Controller-Ablauf.
- Keine Shell, Passwort ausschließlich in Kindprozess-Umgebung, Zeitlimit.
- Proxmox-Token-Header, Gast-Aktionspfad, TLS-Prüfung und bereinigte Fehlermeldungen.

`npm run check`: Server-/Browser-Syntax geprüft. macOS-Startskripte mit `zsh -n` geprüft.

## Browserprüfung

Lokaler Demo-Backendstart erfolgreich. HTTP-Statusabruf und Dashboard im integrierten Browser geprüft. Keine Browser-Fehler/Warnungen in der geprüften Sitzung.

- Desktop-Übersicht, Hardware- und Proxmox-Tab.
- Responsive Ansichten bei 390 × 844 (Handy) und 768 × 1024 (iPad); kein horizontaler Überlauf auf dem geprüften iPad-Layout.
- Einmaliger Proxmox-Dialog für Container 201, korrekte Eingabe, simulierter Start und erfolgreiche Auftragsmeldung.
- iDRAC-Dialog mit R720-Bestätigung, simulierter Soft-Shutdown, Wechsel auf ausgeschalteten Status und passende Button-Sperren.
- Demo-Banner dauerhaft sichtbar; die simulierten Vorgänge kontaktieren keine Hardware.

## Grenzen

Keine echten Zugangsdaten lagen vor. Die reale Verbindung zu iDRAC7/Proxmox, tatsächlich verfügbare Sensoren, Token-ACLs, TLS-Zertifikat, ACPI-Verhalten und Gast-Shutdowns konnten daher hier nicht geprüft werden. Es wurden keine realen Serveraktionen ausgeführt. Der zuvor vom Benutzer erfolgreich ausgeführte IPMI-Statusaufruf bestätigt das gewählte lanplus-Verfahren; er ersetzt keine Prüfung dieser Anwendung auf dem Zielnetz.

Keine physische iPhone-/iPad-Safari-Sitzung, kein Dauertest und kein unabhängiger Security-Audit. Startskripte und LaunchAgent-Vorlage verändern kein System automatisch; Autostart wurde nicht installiert.

ZIP wird ohne .env, Zugangsdaten-Dateien, Logs, temporäre Testdaten oder node_modules geliefert.
