# Validierung · v0.5

Stand: 16.10.2026. Lokal auf macOS mit Node.js v25.2.1 geprüft; Projektvorgabe Node.js >=22.

`npm run check`: erfolgreich. `npm test`: **36 bestanden, 0 fehlgeschlagen**.

Die bestehenden Prüfungen für LAN/CIDR, Host/Origin, CSRF, Aktionsbestätigung, Audit, feste IPMI-Befehle, TLS/Secrets, Gastdaten, Startbildschirm, Exporte und Browser-Einstellungen bleiben enthalten.

Neue Tests: Trapezberechnung zu kWh; echte Nullwerte; Aktivitätszuordnung; fehlende Werte und lange Lücken; kein Überbrücken von Neustarts; Tarifwechsel innerhalb eines Intervalls; historische Kosten; lokale Tagesgrenzen und 23-/25-Stunden-Tage; doppelte Stunden; halbstündige Zeitzone; Journal-Nachlesen nach Absturz; abgebrochenes Journalende; beschädigter Haupt-Checkpoint; Schreibschutz, mehrere Schreiber, Uhr-Rücklauf und Schreibfehler; Erhalt der Tagesaggregate in beiden Checkpoints bei Rohjournal-Bereinigung; automatisches Sammeln ohne Browser-/HTTP-Aufruf; geschützter Tarif-Endpunkt, JSON-Auswertung und private Datenpfade; Auswahl des benannten Gesamtleistungssensors.

## Browserprüfung

- Energieansicht, Monate, sieben Tage, Heute, freie Datumsbereiche und Diagrammwechsel zwischen kWh, Kosten und mittlerer Leistung geprüft.
- Arbeitspreis auf 0,42 €/kWh geändert. Nach Beenden/Neustarten des Node-Servers waren Preis, Tagesaggregate und Journal vorhanden.
- CSV über die Website heruntergeladen: Tagesanzahl, Einheiten und deutsches Dezimalformat geprüft.
- Champagner-Lichtakzent und ruhige Bewegung gespeichert und nach Neuladen wiedergefunden; Linsenanimation war deaktiviert. Danach Standarddarstellung wiederhergestellt.
- Mobile Mehr-Navigation zu Hardware, Aktivitäten und Verbindungen/Look geprüft. Bestehende Bereiche bleiben erreichbar.
- Breiten 320, 390, 768 und 1280 Pixel: kein horizontales Dokument-Überlaufen in den geprüften Ansichten. Breite Tabellen scrollen innerhalb ihrer eigenen Fläche.
- Nach Backend-Neustart stand die Sensorquelle Pwr Consumption an der Leistung. Keine JavaScript-Fehler im abschließenden Browserprotokoll.
- Desktop-, Verlaufs- und Handy-Vorschauen gesichert, temporäre Browseransicht geschlossen und Größenüberschreibung zurückgesetzt.

## Paketprüfung und Grenzen

ZIP enthält ausschließlich Quellcode, Beispielkonfiguration, Icons, Startskripte, Tests und Dokumentation. Keine echte .env, CA-/Secret-Dateien, Betriebslogs, Energieaufzeichnungen, Lock-Dateien, node_modules oder Test-Downloads. Archivintegrität erfolgreich geprüft. Das frisch entpackte ZIP startete auf einem separaten Port ohne Paketinstallation. Im echten Betriebsmodus waren weder Demo-Verbrauchsdaten noch ein Beispielpreis vorhanden. HTML, Module und Energie-API lieferten erwartete Antworten; private Datenpfade blieben gesperrt.

Alle Gerätewerte und Power-Aktionen wurden simuliert. Echte Erreichbarkeit, Sensorumfang, Zertifikate und Rechte müssen mit deiner vorhandenen Konfiguration bestätigt werden. Responsive Browsergrößen ersetzen keine Prüfung auf physischen Apple-Geräten.

Die Energieanzeige integriert IPMI-Leistungswerte und ersetzt keinen externen Stromzähler. Verbrauch wird nicht präzise auf einzelne VMs verteilt. Aufzeichnung benötigt einen aktiven Mac und Node-Server. Fehlende Zeiten bleiben Messlücken; bisherige LAN-/VPN-Grenzen gelten weiter.
