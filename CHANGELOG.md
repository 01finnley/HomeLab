# Changelog

## 0.6.0 · 16.10.2026

- Eigenes Home-Menü nach dem einmaligen Startbildschirm; Start wartet auf Konfiguration und Darstellung, nicht auf Geräteabfragen.
- Genau vier feste Hauptkategorien auf allen Bildschirmgrößen: Home, Server, Dienste, Energie. Hardware/Monitor als Server-Unterbereiche; Aktivitäten und Einstellungen über Home. Alle bisherigen Funktionen bleiben erhalten.
- Unmittelbarer Kategorienwechsel mit lokalen Lade-/Fehlerzuständen, geteiltem Status-Cache und zusammengeführten Anfragen. Kein Vollbild-Lader beim Wechseln, keine Ladeanimation in den Dock-Schaltflächen.
- Vier separate schwarz-weiße Glaskacheln, 12 px Zwischenraum, angepasste Radien; Leistenhöhe weiter 76 px. Graphit, Silber und Platin ersetzen farbige Lichtakzente bei weiter kompatiblen Browser-Sicherungen.
- Home und Einstellungen ohne Geräte-Polling; Energiebericht unabhängig abrufbar. Automatischer Energie-Sammler im Backend unverändert.
- Gültige Direktlinks bleiben erhalten; verspätete Antworten öffnen nach dem Verlassen eines Gastlinks keinen Dialog. Fehlgeschlagene Aktualisierung bewahrt vorhandene Daten und sperrt veraltete Steuerung.
- 41 automatisierte Prüfungen einschließlich Navigation, Start ohne Gerätedaten, Cache/Fehlerbehandlung und weiterhin aller Sicherheits- und Energieprüfungen.

## 0.5.0 · 16.10.2026

- Eigene Energie-Kategorie mit automatischem, browserunabhängigem Hintergrundsammler und dauerhaftem privaten Journal auf dem Mac.
- kWh, tarifbezogene Kosten, Verbrauchslisten, Stunden-/Tages-/Monatsdiagramme, individuelle Zeiträume und Messabdeckung.
- Aktivitätszuordnung zum Gesamtserververbrauch, letzte Messpunkte, CSV und JSON-Auswertung.
- Zentrale Tarifhistorie mit Aufteilung an Tarif-, Tages- und Zeitumstellungsgrenzen; keine Rückrechnung über Lücken oder Neustarts.
- Abgesicherter Schreibpfad mit Journal-Synchronisierung, Checkpoints, Wiederherstellung, Aufbewahrung und Schutz vor mehreren Schreibern.
- Benannter Gesamtleistungssensor statt beliebigem ersten Wattwert; unklare Netzteilwerte werden nicht als Verbrauch gezählt.
- Optische Energielinse, interaktive Lichtreflexionen, Mint/Eisblau/Champagner, sanfte bzw. ruhige Bewegung und aufgeräumte mobile Navigation.
- Bestehende Funktionen, Sicherheitsmodell, .env und CA-Setup erhalten. Demo mit getrennten simulierten Beispieldaten.

## 0.4.0 · 15.10.2026

- Vollständiger Startbildschirm mit Logo, echten Bereitschaftsphasen und Wiederholungsoption; Oberfläche erst nach erster abgeschlossener Statusantwort sichtbar. Direkte Gast-Links warten auf Details.
- Dunkles Glass-Material mit Lichtkanten, subtilen Reflexionen, Tiefenwirkung und zugänglichen Alternativen.
- Monitor für CPU, RAM, Leistungsaufnahme und Einlasstemperatur; gewichtete Node-CPU, 240 Messpunkte, Zeitraumauswahl, Spitzenwerte, CSV.
- Energie-/Kosten-Näherung mit Messabdeckung statt Hochrechnung über Lücken.
- Hinweiszentrum, lokale Schwellwerte, Schnellsuche mit Tastaturbedienung, Listenansicht, Sensorfilter und Sensor-CSV.
- Gast-Notizen, Adresskopie, lokale Sicherung/Import, Abfragepause mit gesperrter Steuerung, Vollbild und beobachtete Statuswechsel.
- Bestehende Funktionen, .env-Schlüssel, CA-Setup, Geheimnisschutz und Bestätigungsablauf beibehalten.

## 0.3.0

Liquid Glass, reduzierte Transparenz und Bewegung, installierbare Web-App-Icons.

## 0.2.0

Gast-Details, CPU-Verlauf, Konfiguration, Netzwerk, Snapshots, Proxmox-Konsolenlinks, Favoriten und Dienstelinks.

## 0.1.0

Lokales iDRAC7-/Proxmox-Dashboard mit serverseitigen Zugangsdaten und kontrollierten Aktionen.
