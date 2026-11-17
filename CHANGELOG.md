# v0.23 · 05.11.2026

- Kräftige, sättigungsgewichtete Bildakzente statt ausschließlichem Farbdurchschnitt; neutraler Weißabgleich, HSV-Sättigung, obere/untere Bildzone. Bestehende Einstellungen werden kompatibel ergänzt.
- Gewünschter Ambilight-Zustand bleibt bei Ausfällen erhalten. Begrenztes Wiederverbinden, keine veralteten Farbbefehle; unveränderte Bilder beenden den Modus nicht. Manuelle Steuerung behält Vorrang.
- Robuste fortlaufende Browser-JPEGs mit Revision, Timeout, Retry und Sichtbarkeitssteuerung. Eigenes begrenztes Bildabrufbudget; MJPEG-Endpunkt bleibt verfügbar. Aufnahme und Erkennung unverändert.
- Optionaler lokaler LSC-/Tuya-Adapter mit persistentem Helfer, Statusprüfung vor Schreiben, Unterstützung des Standard-RGB-Profils 20/21/24 und getrennten Leinwand-Zonen. Schlüssel nur serverseitig/stdin. Fehlende Einrichtung bleibt unbekannt. Kein tatsächlicher Panel-Erfolg ohne Local Key behauptet.
- Sechs Panels vor der Soundbar im Raum, eigene Kamerafahrt, Geräte- und Showanzeige mit tatsächlicher gemeldeter Farbe. Alle bisherigen Funktionen erhalten.

---

# v0.22 · 02.11.2026

- Beamer-Ambilight unter /ambilight: ausschließlich Logitech-USB → WiZ, mit vierpunktiger, perspektivischer Leinwandkalibrierung und einer Startvorlage aus dem bereitgestellten Foto.
- Lokaler Swift-Helfer für Core-Image-Farbmittelwerte und optionale Vision-Rechteckvorschläge. Keine neue Kamera-/Mikrofonaufnahme durch den Helfer, keine Bildspeicherung durch Ambilight.
- Gamma-bewusstes Mitteln, Rand-/Schwarzbalkenbehandlung, Farbstärke, einstellbare Glättung, feste Helligkeitsobergrenze und optionales Folgen der Bildhelligkeit.
- Reservierter, bestätigter WiZ-Schnellpfad, keine Tapo-/Hue-Synchronisierung. Manuelle WiZ-Aktionen stoppen zuerst Ambilight. Präsenz überspringt nur WiZ, solange es reserviert ist.
- Schalter, Quellenausfall-/Formatprüfung, geordnete Abschaltung und Wiederherstellung des vorherigen Lichtzustands; keine automatische Aktivierung nach Neustart.
- Showmodus um Tageslicht/Sonnenzeiten, Systemwerte und Lichtstimmung erweitert, jeweils ausblendbar.
- Alle bisherigen Anzeigen, Journal-/Aufnahmefunktionen, 48-Stunden-Bereinigung, Energie, Editor, Galaxie, iDRAC/Proxmox und vier Hauptkategorien bleiben enthalten.

# v0.21 · 30.10.2026

- Separater Showmodus unter /show; ursprüngliches Raumkino unter /room bleibt erhalten.
- Ruhige wechselnde Ansichten: Zimmer, Open-Meteo-Wetter für Viersen, aktuelle Licht-/Kamerastatus und redaktionelles Stadtwissen mit Primärquellen.
- Eigene lokale Textkarten, einstellbares Tempo und Inhalte; Browser speichert die Anzeigeauswahl.
- Uhrzeit, Datum und Anwesenheitsanzeige bleiben sichtbar. Touch-/Tastatursteuerung, Vollbild, Wake-Lock-Versuch und reduzierte Bewegung; versteckte Infoseiten belasten die 3D-Ansicht nicht.
- Wetter wird serverseitig auf eine feste Zieladresse begrenzt und mit Timeout, Größenlimit, Cache, Ausfallkennzeichnung und optionaler vollständiger Abschaltung geladen.
- Journal-Schalter: dauerhafte, serverweite Einstellung; Ausschalten schließt laufendes Ereignis und Video/Ton ab. Bestehende Einträge und 48-Stunden-Bereinigung bleiben erhalten. Lichtautomatik läuft unabhängig.
- Aufgeräumte Home-Einstiege, kürzerer Journal-Einstieg und mobile Journal-Steuerung; vier Hauptkategorien bleiben erhalten.

# v0.20.0 · Ereignisvideo, optionaler Ton und Mobile

- Fortlaufende H.264-/AAC-MP4-Aufnahme mit beiden Kameraperspektiven, kurzen RAM-Vorlaufbildern und Minutenabschnitten. Gemeinsame Bildquellen, kein FFmpeg. Optionaler expliziter Logitech-Audioeingang mit eigener macOS-Freigabe.
- Feste 48-Stunden-Bereinigung einschließlich alter Startbilder und einzelner Clips langer Ereignisse; zusätzliches Videobudget. v0.19-Fotoeinträge werden migriert.
- Geschützte MP4-Range-/HEAD-Routen, bestätigte einzelne Ereignislöschung, mitbeendete laufende Aufnahme und keine sofortige Neuerstellung derselben Phase.
- Mobile Ereignisliste/Details, Perspektivvergrößerung, Spulen und automatische Clip-Fortsetzung. Devices-Aktionen nebeneinander und verschiebbare Raumwerkzeuge, Power-Buttons in zwei Spalten.

# v0.19.0 · Anwesenheitsjournal

- Lokale Anwesenheitsphasen mit Beginn, Ende, Dauer und JPEGs beider Perspektiven; Datumssuche und responsive Glas-Ansicht unter Devices.
- Zwei positive Prüfungen vor Beginn, bestätigte Abwesenheit vor Ende; Unterbrechungen bei langer Kameralücke/Neustart, keine Identitätszuordnung. Manuelle Lichtpause stoppt das Journal nicht.
- Atomare Sicherung, private Dateirechte, einzelne Schreibinstanz, 30 Tage / 500 Einträge / 256 MiB Standardgrenzen. Daten beim Update mitnehmen.
- Bilder nur über geschützte registrierte API-Pfade, getrennte synthetische Demo. Bisherige Kameravorschau, Rückblick und alle Managementfunktionen bleiben enthalten.

# iDrac_management v0.18 · Kameras und Live-Rückblick

Devices enthält **Lichter / Kameras**: Tablet und Logitech mit eigenem Livefenster, rollendem 30-Sekunden-Rückblick, Zeitregler, Pause und Vollbild. Schwebende Glas-Vorschauen im Zimmer sind mit den modellierten Kamerapositionen verbunden; per „Kameras ▣“ ausblendbar. Auf Handys stehen die vollständigen Fenster über die Geräteauswahl bereit.

**[Einrichtung, Bedienung und Grenzen: CAMERA_VIEW.md](CAMERA_VIEW.md)**. Auf dem Mac mini alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen. Im neuen Ordner `npm run devices:setup`, `npm run presence:setup`, `npm run presence:usb:setup` und bei bisheriger Mikrofon-Nutzung `npm run presence:audio:setup`, dann `npm start`. Bestehende UIDs und Zugangsdaten behalten. Bei erneut erforderlicher Freigabe die vorhandenen `presence:usb:authorize` / `presence:audio:authorize` verwenden.

Bei aktivierter Personenerkennung ist die Ansicht standardmäßig verfügbar; `CAMERA_VIEW_ENABLED=false` kann sie separat abschalten. Standard 5 Bilder/s und 64 MiB Puffer pro Kamera, keine Tonspur oder dauerhaften Aufnahmen. Der Rückblick baut sich nach dem Start erst auf. Gemeinsame Quellen für Vorschau und Erkennung, weiterhin LAN/VPN, kein zusätzlicher Login oder Internet-Port. Alle bisherigen Funktionen bleiben enthalten.

---

# v0.17 · 25.10.2026

- Zweite Perspektive durch lokale Logitech-USB-Kamera mit expliziter UID/Berechtigung, Frame-Test und getrennten Kamerazuständen. Kamera-Fusion: eine positive Sichtung genügt; Abwesenheit nur bei zwei gültigen leeren Perspektiven, keine doppelten Nebelpositionen derselben Sichtung.

- Gemessener Grundriss 320 × 360 cm, Kniestock 110 cm, Bett 200 × 100 cm; Dachschräge, Raumfahrt, Licht und grobe Kameraprojektion an neue Proportionen angepasst.
- Neue Möbeldetails nach sieben Fotos: Tagesbett mit drei Kästen, breiter dreispaltiger Schrank mit offenen Fächern und Tablet, realistisch niedriger Arbeitsplatz mit Monitoren, Wandablage/Spiegel, Tür, Leinwand/Medienmöbel, Heizkörper und Nachttisch.
- Kamera: zusätzliche Körperposen-Prüfung und maßvolle Belichtungskorrektur für dunkle Aufnahmen; weiterhin lokale Analyse ohne Bildspeicherung. Ausfall-/Dunkelheitsregeln bleiben erhalten.
- Optionaler nativer Mac-mini-Audiohelfer mit expliziter Mikrofonfreigabe, Gerätewahl, Pegeldiagnose, Grundpegelanpassung und begrenzter Unterstützung letzter Sichtungen. Keine Tondateien oder Spracherkennung; Geräusche allein schalten kein Licht ein und erhalten keine Position.
- Audio standardmäßig aus, in Demo immer aus; Diagnose im Präsenzdialog, getrennte Einrichtung und Anleitung. Alte Funktionen und Konfigurationen erhalten.

---

# v0.16 · 25.10.2026

- Eigenständiges Raumkino `/room` für dauerhafte Tablet-/Monitoranzeige: durchgehende weiche Kamerafahrt, große Uhr und Anwesenheit, hervorgehobene Gerätenamen; kurz eingeblendete Bedienung, Pause, Vollbild, optionaler Nebel.
- Geschätzte anonyme Personenbereiche aus aktuellen Oberkörperpositionen, begrenzter weicher 3D-Nebel, geglättete Bewegung und Ausblendung bei fehlenden/veralteten Daten. Konfigurierbare Kameraausrichtung, kein behaupteter 3D-Scan.
- Erkennungsrate standardmäßig etwa ein Bild pro Sekunde, ohne parallele Verarbeitung und ohne Bildspeicherung. Alte Lichtaktionen und Ausfallregeln bleiben erhalten.
- Mac-mini-/WallPanel-Anleitung; erneutes Bauen des lokalen Helfers für die erweiterten Positionswerte. Alle bisherigen App-Funktionen erhalten.

---

# v0.15 · 25.10.2026

- Raum nach ergänzenden Fotos: Bett um 90° gedreht, Grundriss 25 % länger, Möbelproportionen beibehalten, Regal/Spiegel knapp über Monitoren, Projektorablage, hellere Materialien und transparentere Wolkendecke.
- Lokale allgemeine Personenerkennung mit Apple Vision auf dem Mac mini; keine Cloud, Aufzeichnung oder Gesichtserkennung. Kompilierung auf dem Zielgerät, ohne mitgelieferte Binärdatei.
- Backend-Automatik für WiZ/Tapo: bestätigte Anwesenheit, Abwesenheitszähler, dimmen, aus, Wiederherstellung der Helligkeit; frische Zustände vor Aktionen, manuelle Pause, Kamera-/Bildfehler und nicht bestätigte Befehle gesondert behandelt.
- Präsenzdialog mit Status, Pause/Fortsetzen und Aktionsjournal; interaktive simulierte Szenarien ausschließlich im Demo-Modus.
- Geschützte API, feste lokale Kameraadresse, begrenzte JPEG/MJPEG-Lesevorgänge, Diagnose und Setup-Skripte; ausführliche MacBook→Mac-mini-Anleitung und alternative Kameraserver-App.
- Bestehende Funktionen und Gerätekorrekturen erhalten.

---

# v0.14 · 2026-10-25

- Devices zeigt ein interpretiertes 3D-Zimmer nach den sechs Referenzfotos, mit Dachschräge, Bett, Fenster/Heizkörper, Arbeitsplatz, Regal, Leinwand und Wolkendecke. Geschätzte Proportionen, keine Originalfotos als Assets.
- Bestätigte Lichtfarben und Helligkeit färben Fußleisten, Pendellampe und inszenierte Reflexionen. Hue Bluetooth bleibt ohne Live-Zustand.
- Perspektive, Draufsicht, ausblendbare Decke, vergrößerter Raumfokus und Wechsel zum bisherigen Kosmos. Lichtauswahl im großen Modell öffnet die Bedienung wieder.
- Separater Raum-Renderer mit flächigem Fallback; bestehende Datei-/Galaxiekameras und alle Funktionen bleiben erhalten. Keine zusätzlichen Laufzeitabhängigkeiten für das Zimmermodell.
- WallPanel-Pro-Stream und kostenlose Kamera-Alternative dokumentiert. Gemeldeter Endpunkt antwortete zuletzt mit HTTP 503; keine Kamerabilder gespeichert. Keine Präsenzautomatik in diesem Update aktiviert.

---

# v0.13.1 · 2026-10-25

- WiZ RGB-Befehle ohne ungültiges temp=0 und ohne unnötige Szenenparameter; Fehlerursache mit echtem Gerät reproduziert und Korrektur bestätigt.
- Tapo L530E(EU): TPAP erkannt und neuen lokalen Adapter tapo 0.12.0 eingebaut. Anmeldung, Farbe, Helligkeit und Weißtemperatur an echter Lampe bestätigt; alte .env unverändert kompatibel. Setup erneut ausführen.
- Reine Helligkeitsänderungen erhalten den Farb-/Weißmodus.
- Getrennte, bereinigte Fehler für Einrichtung, Kontobestätigung, Anmeldung und Anmeldesperren. Fünf Minuten Rückzug bei Authentifizierungsfehlern. Keine Rohfehler oder Zugangsdaten im Browser.
- Alle bisherigen Funktionen und Schutzregeln erhalten.

---

# v0.13 · 2026-10-25

- Neue Beobachtungskategorie Devices mit abstrakten dreidimensionalen Lichtorbits, Wolkenschicht und zentralem Lichtkern. Keine Nachbildung eines Raums. Live-Farben folgen bestätigten Geräteeinstellungen und werden bei Offline/Aus/unklarer Farbe neutral.
- Lokales WiZ-UDP für 10.0.10.19, optionaler python-kasa-Helfer für Tapo L530 unter 10.0.10.39. Hue Bluetooth sichtbar ohne behauptete Anbindung.
- Ein/Aus, RGB-/Helligkeitsentwürfe mit Anwenden, Tapo-Weißtemperatur, Farbpunkte, Lade-/Fehler-/Read-only-Zustände und responsives Bedienfeld. Geräteabfragen unabhängig vom Serverstatus.
- Private feste Zieladressen, vorhandene LAN-/Host-/Origin-/CSRF-Schranken, Schema- und Werteprüfung, Sperre/Abkühlzeit je Licht und Audit vor Schreibzugriff. Tapo-Secrets nur über stdin, bereinigte Fehler, begrenzte Prozesslaufzeit.
- Eigenes optionales Python-Setup mit festgehaltenen getesteten Paketversionen. Demo ohne Python/Secrets/Hardware. Alle bisherigen Management-, Editor-, Energie- und Galaxiefunktionen erhalten, inklusive dezenter Sternbeschriftungen.

# v0.12.2 · 2026-10-20

- Die normalen Sternbeschriftungen auf 11–14 px, Auswahl auf 12–15 px reduziert; bei Full HD rund 13/14 px. Handy 11/12 px.
- Normale Schriftstärke, kleinere Polster und ein zurückhaltender Hintergrund. Gemessene Platzierung, Kamera, Story-Infos und alle übrigen Funktionen bleiben erhalten.

# v0.12.1 · 2026-10-20

- Namen direkt an den Sternen der normalen Galaxie auf 18–28 px vergrößert, Auswahl auf 21–32 px; Handy 16/19 px. Hellerer Text und lesbarer Hintergrund. Die schwebenden Story-Notizen aus v0.12 bleiben erhalten.
- Echte Textbreiten/-höhen für Abstände und Überlagerungsschutz; Platzierung bei Bedarf links/ober-/unterhalb des Sterns. Beschriftungen bleiben innerhalb des verfügbaren Atlasbereichs. Keine Verkleinerung der Schrift bei dichten Szenen.
- Vollständige Namen als Titel; alle Dateisterne und bisherigen Funktionen erhalten.

# v0.12 · 2026-10-20

- Dateiname, Pfad, Datum und Größe im schwebenden Galaxie-Callout vergrößert; Kontrast, Textgewicht und responsive Platzierung angepasst, weiterhin ohne Kartenkasten.
- Automatische Ab-/Anflüge bilden eine gemeinsame Kurve. Position und Geschwindigkeit bleiben am Dateiumschaltpunkt kontinuierlich; verspätete UI-Frames verschieben nicht den Tourtakt. Zusatzglättung der fertigen Flugkurve entfernt.
- Gemeinsame Kamera-/Tourzeit: Interaktion und Tab-Rückkehr erzeugen keine getrennten Verzögerungen. Modale Suche hält die Flugzeit an, Fortsetzung setzt an derselben Stelle fort. Manueller Wechsel und Pause bleiben verfügbar; automatischer Wechsel behält einen eingestellten Zoom.
- Pausierte Ansicht wird beim Wechsel zwischen Hoch-/Querformat neu ausgerichtet.
- Sternhalos und Nahnebel reduziert, hochpräzise Nebelberechnung mit Fallback. WebGL-Automatik auf größeren Displays bei bis zu 50000 Dateien mit 60-fps-Ziel; große Kataloge und Sparmodus behalten ihre Grenzen. Kein Auslassen von Dateisternen.
- Sechs zusätzliche Regressionstests für durchgehende Fluggeschwindigkeit, manuelle Sprünge, gemeinsame Uhr, Renderreihenfolge, Zoom und pausierte Größenwechsel. Alle bisherigen Funktionen bleiben enthalten.

# v0.11 · 2026-10-20

- Eigene dunkle Editor-Ansicht unter /editor, Home-Verknüpfung und Einstieg aus dem Atlas/Datei-Galaxie-Modus.
- Projektdateibaum, zwölf Tabs, UTF-8-Bearbeitung, Grundsyntaxfarben, Zeilennummern, Dateipfadsuche, Suchen/Ersetzen, neue Dateien/Ordner, Tastaturkürzel und responsive Seitenleiste.
- Separate explizite Ordnerfreigabe, optionales Schreiben, Pfad-/Symlink-/Hardlink-/Größenschutz, CSRF/Origin/Host-Prüfungen, Versionskonflikte, atomare Speicherung und zehn private Sicherungen je bearbeiteter Datei.
- Normale Ordneransicht mit vollständiger Hierarchie, Verbindungslinien und weicher GPU-Interpolation; automatischer Galaxieflug und alle bisherigen Funktionen erhalten.
- EDITOR.md beschreibt Einrichtung, Mac-Dateirechte, VM-Grenzen und Sicherungsexport. Keine neuen Runtime-Abhängigkeiten.

# Changelog

## 0.10.0 · 19.10.2026

- Vollständiger Sternenkatalog in einem gemeinsamen Grafikpuffer: jeder erfassten Datei entspricht ein eigener Punkt, unabhängig von sichtbaren Listenzeilen oder Grafikqualität. Keine Dateiseiten in der UI.
- Neue Spiralgalaxie mit Sternenkern, interstellarem Staub, feinen Sternsprites, stabilen Koordinaten und angepasster Helligkeit bei großen Populationen.
- Eigene Grafik-ID für jeden Dateistern ermöglicht direkte Auswahl; durchgehende virtuelle Dateiliste und vollständige Suche ohne Seitenwechsel, auch direkt im Galaxie-Modus.
- Automatische Kameraflüge: Anflug auf Dateien, ruhige Nahansicht und kontinuierlicher Weiterflug durch die Sternwolke. Pause und reduzierte Bewegung bleiben unterstützt.
- Explizite Home-Wurzel im Backend erlaubt, bestehende Schutzfilter bleiben aktiv. Standardgrenze 250000, optional bis 1000000 Einträge; Datei-Import bis 256 MiB.
- Bestehende Management-, Energie-, Sicherheits- und Netzwerkfunktionen bleiben erhalten.

## 0.9.0 · 19.10.2026

- Rekursives Metadaten-Inventar ohne feste Ordnertiefe, standardmäßig 100.000 Einträge, konfigurierbar bis 250.000. Normale Daten-Unterordner eingeschlossen; Geheimnisfilter und Symlink-Schutz bleiben erhalten.
- Neue lesende Datei-API, vollständige globale Suche, blätterbare Gesamt-/Ordneransichten und exakter Fokus auf Treffer hinter der ersten Seite. Vollständige Summen statt Vorschau-Summen.
- Reiner Galaxie-Modus mit animierten Linien, frei schwebenden Dateiangaben ohne Kasten, automatischem Rundgang durch alle Dateiseiten, Pause, Tastatur und ausblendbarer Steuerung.
- Tatsächliche Erstellungszeit aus birthtime, sofern verfügbar; alte Manifeste kompatibel und fehlende Angaben ausdrücklich gekennzeichnet. VM-Sammler mit konfigurierbarer Inventargrenze.
- Datei-Abfrage unabhängig von langsamen Proxmox-RRD-Anfragen, Schutz vor überholten Suchantworten und Inventarwechseln. Alle bestehenden Management-/Energiefunktionen unverändert enthalten.

## 0.8.0 · 19.10.2026

- OBSERVER als Observatorium mit vier Kapiteln, automatischer Expedition, Kamerafahrten, orbitalen Konturen, gerichteten visuellen Lichtströmen und interaktiven Beschriftungen. Alle bisherigen Management-Funktionen bleiben enthalten.
- Separate lesende Proxmox-RRD-Anbindung für Node-/Gast-RX/TX, Stundenverlauf, Mengen mit Messabdeckung, Spitzen und Trendvergleich. Keine Doppeladdition von Nodes und Gästen und keine Überbrückung von Messlücken.
- Optionaler Datei-Atlas aus explizit freigegebenem Ordner oder VM-Inventar, mit Suche, Untergalaxien, Breadcrumbs und Metadaten-Inspektor. Keine Dateiinhalte oder Symlink-Verfolgung.
- Optionaler fertiger Zeek-JSON-Importer für echte Protokollgruppen und Verbindungen; Quellen-/Zeitfenster-/Richtungskennzeichnung, Grenzen und veraltete Zustände. Keine automatische Paketerfassung.
- Vollständige Analyse auch auf dem Handy, JSON-Momentaufnahme, kompatible Einstellungen/Startskripte, keine neuen Laufzeitabhängigkeiten.
- Zusätzliche Prüfungen für RRD-Integration, Lücken, Teilfehler, begrenzte Anfragen, Metadatenfilter, Feed-Validierung und lesende API-Grenzen.

## 0.7.0 · 19.10.2026

- Neue lesende Subpage /live mit eigenem OBSERVER-Design für den zweiten Monitor; Einstieg über Home und Server → Monitor. Vier Hauptkategorien bleiben unverändert.
- Prozedurale Galaxien, räumliche Neural-Verzweigungen, Sternfelder und animierte Verbindungslinien; Auto-Tour, Fokuswahl, Mausrotation/Zoom, Pause und Kinoansicht.
- Echte iDRAC-/Proxmox-Telemetrie, Ressourcenhierarchie, Statusjournal und heutige Energieauswertung. Visuelle Effekte sind als solche erklärt; Demo-, Aus-, Fehler- und veraltete Zustände sind klar gekennzeichnet.
- WebGL mit vereinfachtem Canvas-Fallback, drei Qualitätsstufen, drei Paletten und sparsamem Verhalten bei unsichtbaren Tabs. Grafikpuffer werden wiederverwendet, lokale Abfragen zusammengeführt, Wiederholungen gebremst.
- Vollbild, Tastatursteuerung, optionales Screen Wake Lock und Mac-Startverknüpfung für den bereits laufenden Server.
- Zusätzliche Prüfungen für Datenvalidierung, Statuswahrheit, Topologiegrenzen, endliche Geometrie, Monochrom-Palette, Polling/Lifecycle und Schutz der neuen Routen.
- Bestehende Energie-, Sicherheits- und Gastfunktionen bleiben vollständig erhalten. Keine neuen Laufzeitabhängigkeiten oder Pflichtvariablen.

## 0.6.2 · 16.10.2026

- Hintergrundsammler fragt in jedem Intervall frisch ab, auch bei längerem POLL_SECONDS-Cache. Parallele Abfragen bleiben zusammengeführt.
- IPMI prüft den Chassis-Power-Status vor und nach der Sensorabfrage. Wechsel und fehlgeschlagene Nachprüfung geben keinen gültigen Betriebsmesswert frei.
- Telemetrie und Energiejournal verwerfen Leistungswerte bei ausgeschaltetem oder unbekanntem Status; keine kWh-/Kostenfortschreibung und kein Interpolieren über Aus-/Einschaltgrenzen.
- Energieansicht und Übersicht kennzeichnen „Server aus · Zählung pausiert“. Messprotokoll zeigt den Status je Eintrag. Reguläre Statusprüfungen laufen zum Erkennen des Einschaltens weiter.
- Vorhandene Daten und Tarife unverändert kompatibel. Historische Fehlzählungen werden nicht automatisch aus alten Aggregaten entfernt.
- Vier zusätzliche Regressionstests für alte Wattwerte bei ausgeschaltetem Server, Statusübergänge, IPMI-Nachprüfung, Anzeige sowie automatischen Betrieb ohne Browser trotz langem UI-Cache.

## 0.6.1 · 16.10.2026

- Untere Navigationsleiste näher an den Bildschirmrand gesetzt: 4 px Außenabstand statt 12–14 px. Auf iPhone mit Home-Indikator zählt dessen Sicherheitsbereich ohne zusätzlichen Rand. Leistenhöhe, Kachelradien und innere Abstände unverändert.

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
