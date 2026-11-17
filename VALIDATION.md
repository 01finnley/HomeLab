# Validierung · iDrac_management v0.4

Geprüft am 15.10.2026. Lokaler Node-Server, Node.js v25.2.1 auf macOS; Projektvorgabe Node.js >=22.

## Automatisierte Prüfung

`npm run check`: erfolgreich. JavaScript-Syntax aller Module und Skripte geprüft.

`npm test`: **25 Tests erfolgreich, 0 fehlgeschlagen**. Enthalten sind insbesondere:

- LAN/CIDR, erlaubte Hosts, Origin, CSRF, Pfadzugriffe, geschützte Konfigurationsdateien und feste Befehlslisten.
- Einmalige Bestätigung, Zielbindung, Phrase, Aktionssperre und Audit; keine Zugangsdaten in Prozessargumenten oder Diagnoseantworten.
- Unabhängige Integrationsfehler, zusammengeführte und gecachte Anfragen, Gast-Details und Cache-Invalidierung nach Aktionen.
- Sanitierte Gastkonfigurationen, TLS-/Token-Verwendung, fehlende Zusatzrechte und sichere Service-Links.
- Manifest/Icons und JavaScript-MIME aller Startmodule. Startansicht und verborgenes App-Gerüst bereits in der ersten HTML-Antwort.
- Start wartet auf visuelle Assets und erste Statusantwort. Ein Gerätefehler lässt die App nutzbar werden; Backend-/Asset-Fehler werden abgefangen; erneuter Versuch möglich.
- Nach Kernen gewichtete CPU-Werte, fehlende Daten versus echte Nullwerte, Energieintegration mit ausgelassenen Lücken, Hinweisschwellen, CSV-Formelschutz und begrenzter Browser-Sicherungsimport.

## Prüfung im In-App-Browser

- Repräsentative Seite und alle Client-Assets lieferten HTTP 200 und passende Inhaltstypen.
- Eine getrennte, nicht mitgelieferte Testinstanz gab beim ersten Start absichtlich HTTP 503 zurück. Der Fehler erschien im Startbildschirm. „Erneut versuchen“ startete erfolgreich neu.
- Danach wurde iDRAC um 18 Sekunden verzögert und als nicht erreichbar gemeldet: Währenddessen blieb die App verborgen; anschließend erschienen verfügbare Proxmox-Daten und ein klarer iDRAC-Hinweis. Kein endloser Ladebildschirm.
- Direkter Link zu VM 100 öffnete vollständige erste Detaildaten ohne Detail-Skeleton nach dem Start.
- Schnellsuche nach VM-ID, Auswahl per Enter, Notiz speichern und nach erneutem Laden wiederfinden, leere Notiz entfernen.
- Lokale Schwelle geändert: Hinweiszentrum zeigte den erwarteten CPU-Hinweis. Ursprungswert danach wiederhergestellt.
- CSV im Browser heruntergeladen und Inhalt geprüft; lokale Browser-Sicherung exportiert und erfolgreich wieder eingelesen.
- Pausierte Abfrage sperrte die Steuerung. Manuelle Aktualisierung und Fortsetzen funktionierten.
- Demo-Container 201 über Bestätigungsdialog gestartet: falsche Phrase sperrte Ausführen; richtige Phrase führte ausschließlich die Simulation aus. Proxmox-Auftragsstatus, Audit und beobachteter Statuswechsel sichtbar.
- Einstellungen bei manueller Aktualisierung nicht zurückgesetzt. Kompakte Diensteliste, Sensorensuche und solide Darstellung geprüft; in solider Darstellung kein Hintergrundfilter.
- Responsive Breiten 320, 390, 768, 1024 und 1280 Pixel geprüft: Dokument ohne horizontales Überlaufen in den geprüften Ansichten. 390×844 und 1280×900 als Vorschau gesichert. Viewport-Vorgabe nach Abschluss zurückgesetzt.
- Nach abschließendem Neuladen keine JavaScript-Fehler im Browserprotokoll.

## Paketprüfung und Grenzen

Das ZIP enthält das vollständige Projekt einschließlich `.env.example`, VS-Code-Konfiguration, Startskripten, Tests, Dokumentation und Icons. Ausgeschlossen sind echte `.env`, CA-/Secret-Dateien, lokale services.json, Betriebslogs, node_modules und Testhilfen. Archivintegrität erfolgreich geprüft. Das frisch entpackte Projekt wurde separat auf Port 3102 mit `npm run demo` gestartet, ohne Paketinstallation. HTML, alle Startmodule, Manifest/Icons, Bootstrap-Version, Status, Messverlauf und Gast-Details lieferten die erwarteten Antworten; private Dateien blieben gesperrt.

Es wurden **keine echten Hardware-Aktionen ausgeführt** und keine echten Zugangsdaten verwendet. Erreichbarkeit, Zertifikate, API-Rechte und tatsächliche Shutdown-/Guest-Agent-Reaktionen auf deinem R720/Proxmox müssen mit deiner bestehenden Konfiguration bestätigt werden. Responsive Browsergrößen sind keine Prüfung auf physischen iPhones/iPads. Native Apple-Liquid-Glass-APIs werden nicht verwendet.

Verlauf: bis zu 240 Messpunkte im Backend-Speicher, keine permanente Hintergrundaufzeichnung. Energie: Näherung aus Messintervallen, keine Verbrauchsabrechnung. Hinweiszentrum: lokale Anzeige während der Nutzung, keine Push- oder E-Mail-Benachrichtigung.
