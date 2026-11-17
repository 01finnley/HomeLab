# Validierung · v0.6

Stand: 16.10.2026. Lokal auf macOS mit Node.js v25.2.1 geprüft; Projektvorgabe Node.js >=22.

`npm run check`: erfolgreich. `npm test`: **41 bestanden, 0 fehlgeschlagen**.

## Automatisierte Prüfungen

Die bestehenden Prüfungen für LAN/CIDR, Host/Origin, CSRF, Aktionsbestätigung, Audit, feste IPMI-Befehle, TLS/Secrets, Gastdetails, Exporte und Browser-Sicherungen bleiben enthalten. Der komplette Energie-Testumfang läuft weiter: Trapezberechnung zu kWh, echte Nullwerte, Aktivitätszuordnung, Messlücken/Neustarts, Tarifwechsel, lokale Tagesgrenzen, Sommer-/Winterzeit, Journal-Wiederherstellung, Schreibfehler, Sperren und automatischer Sammler ohne Browser.

Neue bzw. angepasste Prüfungen bestätigen:

- Der einmalige Start wartet auf Konfiguration und Oberflächen-Assets, niemals auf einen Geräte-Statusaufruf. Fehler sind wiederholbar.
- Genau vier Hauptkategorien und eine Zuordnung aller bisherigen Funktionsbereiche.
- Home und Einstellungen benötigen keinen Gerätedatensatz; das Energiejournal lädt unabhängig davon.
- Direkte VM-/LXC-Links werden validiert. Ungültige Ziele fallen auf Home zurück.
- Gleichzeitige Anfragen werden zusammengeführt; frische Werte werden geteilt und erfolgreiche Werte bei fehlgeschlagenem Refresh behalten.
- Unvollständige Statusantworten ersetzen keine validierten Steuerungsdaten.
- Alle Browser-Module einschließlich navigation.mjs werden mit JavaScript-MIME ausgeliefert.

## Browserprüfung

- Home, Serverübersicht, Hardware, Monitor, Dienste, Aktivitäten, Einstellungen und Energie im Demo-Modus geöffnet. VM-Konfiguration und Konsolenlinks bleiben erreichbar. Neustart einer simulierten VM öffnet die unveränderte Bestätigung mit Zielnummer; ohne Bestätigung erfolgt keine Aktion.
- Vier feste Dock-Schaltflächen auf Mac, iPad und Handy. Höhe 76 px, Abstand 12 px bei 390 px Breite, mobile Kachelradien 15 px. Unterbereiche bleiben innerhalb der aktuellen Kategorie erreichbar.
- Breiten 320, 390, 768 und 1280 px: kein horizontales Dokument-Überlaufen in den geprüften Ansichten. Breite Tabellen behalten ihre eigenen Scrollflächen.
- Neutrale Glasnuancen, ruhige Bewegung und deckende Darstellung umgeschaltet; anschließend Silber und Liquid Glass wiederhergestellt. Alte Browser-Einstellungen bleiben einlesbar.
- Separate lokale Testinstanz mit neun Sekunden verzögerter Statusantwort: Home benötigt nur Bootstrap/Assets; das Energiejournal lädt ohne Geräte-Status. Während einer Geräteabfrage bleibt Home sofort erreichbar. Kein zweiter Vollbild-Lader und keine animierte oder beschäftigte Dock-Schaltfläche.
- Direkten Gastlink vor Ende seiner Abfrage verlassen: verspätete Antwort lässt Home geöffnet und öffnet keinen Gastdialog.
- Künstlicher HTTP-Fehler: Meldung und Wiederholung erscheinen im betroffenen Inhaltsbereich. Navigation bleibt verfügbar. Nach Wiederherstellung der Antwort werden die Daten angezeigt.
- Keine JavaScript-Fehler im abschließenden Protokoll der normalen Demo. Desktop- und Handy-Vorschauen gespeichert.

## Paketprüfung und Grenzen

Das ZIP enthält ausschließlich Quellcode, Beispielkonfiguration, Icons, Startskripte, Tests und Dokumentation. Keine echte .env, CA-/Secret-Dateien, Betriebslogs, Energieaufzeichnungen, Lock-Dateien, node_modules oder Testhilfsserver. .env.example ist gegenüber v0.5 unverändert. Vorhandene data/energy-Daten und Tarife bleiben kompatibel; vor dem Umstieg den alten Server sauber beenden und den Datenordner übernehmen.

Das frisch entpackte ZIP startete im echten Betriebsmodus auf einem separaten Port ohne Paketinstallation. HTML, vier Kategorien und alle Browser-Module wurden erfolgreich abgerufen; private Dateien blieben gesperrt. Ohne konfigurierte Geräte waren kein Beispieltarif und keine Demo-Verbrauchswerte vorhanden, fehlende Sensorwerte wurden als Lücken behandelt. Syntaxprüfung und alle 41 Tests bestanden auch aus dem frisch entpackten Paket. Archivintegrität und ausführbare Startskripte wurden geprüft.

Alle Gerätewerte und Power-Aktionen wurden simuliert. Echte Erreichbarkeit, Sensorumfang, Zertifikate und Rechte müssen mit deiner vorhandenen Konfiguration bestätigt werden. Responsive Browsergrößen ersetzen keine Prüfung auf physischen Apple-Geräten.

Die automatische Aufzeichnung und LAN-/VPN-Schutzmechanismen wurden nicht geändert. Verbrauch benötigt einen laufenden Mac und Node-Server; fehlende Zeiten bleiben Messlücken. IPMI-Werte ersetzen keinen externen Stromzähler.
