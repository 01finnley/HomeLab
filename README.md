# iDrac_management v0.23 · kräftigere Leinwandfarben und stabile Kameraansichten

Neue lokale Farbauswahl mit kräftigen Bildakzenten, Weißabgleich gegen Kamerafarbstiche und getrennten Zonen für WiZ und optional LSC-Panels. Kurze Kamera-/Lichtausfälle lassen den gewünschten Modus eingeschaltet; neue Versuche erfolgen automatisch, ohne alte Farbbefehle nachzuspielen. Browserkameras verwenden endliche, fortlaufend aktualisierte Einzelbilder und verbinden nach Fehlern oder Neuladen erneut. Aufnahme und Erkennung bleiben unabhängig.

Die sechs LSC-Panels stehen im Zimmermodell vor der Soundbar unter der Leinwand und sind in Devices, Raumkino und Show eingebunden. **Ohne bestätigte Verbindung bleiben ihre Werte unbekannt.** Beim Nutzer liegt derzeit nur die VirtualID vor; lokale IP und Local Key fehlen noch. Keine reale Panel-Steuerung wird behauptet. [LSC einrichten](LSC.md).

Auf dem **Mac mini auch von v0.22 `npm run ambilight:setup` erneut ausführen**, dann neu starten. Alte `.env`, `certs/` und gesamten `data/`-Ordner behalten. Bisherige Helfer bei einem neuen Projektordner dort neu einrichten. [Update](UPGRADE.md) · [Ambilight/Weißabgleich](AMBILIGHT.md) · [Prüfungen](VALIDATION.md). Alle bisherigen Management-, Energie-, Dateien-/Editor-, Kamera-, Audio-, Journal- und Show-Funktionen sind enthalten.

---

# Neu in v0.22

**[Mac-mini-Update](UPGRADE.md)** · **[Beamer-Ambilight](AMBILIGHT.md)** · **[Showmodus](SHOW.md)**

Devices → **Ambilight** bzw. **`/ambilight`**: Logitech-Bildbereich der Leinwand wählen und die mittlere Bildfarbe ausschließlich auf die WiZ-Kette übertragen. Ein/Aus-Schalter, vier einstellbare Ecken, Foto-Vorlage, automatische Rechteckvorschläge, sanfte Übergänge, Helligkeitsgrenze und sichere Abschaltung bei Quellenfehlern. Kalibrierung wird gespeichert; Synchronisierung startet nach einem Neustart aus. Zusätzliche lokale Auswertung auf dem Mac mini: `npm run ambilight:setup`.

Der Showmodus unter `/show` hat zusätzlich Sonnenzeiten, Systemwerte und Lichtstimmung. Reines Raumkino unter `/room`, alle bisherigen Funktionen und der Journal-Schalter bleiben erhalten.

# Neu in v0.21

**[Showmodus & Bedienung](SHOW.md)** · **[Update auf dem Mac mini](UPGRADE.md)**

- `/room`: bisheriges Raumkino.
- `/show`: Raumkino, Wetter für Viersen, lokale Raumdaten, Stadtgeschichten und eigene Texte im Wechsel; Uhrzeit und Anwesenheit bleiben sichtbar.
- Devices → Journal: Protokollierung serverweit ein-/ausschalten, inklusive laufender Aufnahme; Einstellung bleibt nach Neustart erhalten. Die Lichtautomatik ist unabhängig.
- Home bündelt die Daueranzeigen; die vier Hauptkategorien bleiben erhalten. Keine neuen Pflichtvariablen.

# iDrac_management v0.20 · Ereignisvideo und 48-Stunden-Journal

**Devices → Anwesenheitsjournal** zeichnet die Anwesenheitsphase als MP4 mit beiden Kameraperspektiven auf, optional mit dem ausdrücklich gewählten Logitech-Mikrofon. Spulen, automatische Clip-Fortsetzung, Perspektivvergrößerung, Vollbild, Ereignislöschung und eine neue Handyansicht sind enthalten. Alle bisherigen App-Funktionen bleiben verfügbar.

**[Einrichtung, Ton, Speicherung und Grenzen: RECORDING.md](RECORDING.md)**. Auf dem Mac mini alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen. Zusätzlich zu den bisherigen Einrichtungsbefehlen unbedingt **`npm run presence:record:setup`** ausführen, dann `npm start`. Native Helfer/Umgebungen nicht vom MacBook kopieren. Für Ton separat `presence:record:list` / `presence:record:authorize` verwenden und die Logitech-Audio-UID lokal konfigurieren. Ton bleibt standardmäßig aus.

**Neue feste Aufbewahrung: 48 Stunden**, auch für alte Fotoeinträge. Bereinigung bei laufendem Backend etwa alle zehn Sekunden und beim Start. Zusätzlich Standardbudget 10 GiB / 500 Ereignisse; bei Erreichen werden ältere Daten früher entfernt. Alter `PRESENCE_LOG_RETENTION_DAYS`-Wert verlängert dies nicht. Video umfasst die Bestätigungs-Nachlaufzeit; Aufenthaltsdauer bleibt geschätzt. Lokale Daten unter `data/presence/`; Zugriff weiterhin nur über die erlaubte LAN-/VPN-App.

---

# iDrac_management v0.19 · Anwesenheitsjournal

**Devices → Anwesenheitsjournal** protokolliert bestätigte Anwesenheitsphasen mit Datum, Beginn, Ende, geschätzter Aufenthaltsdauer und je einer Momentaufnahme aus Tablet- und Logitech-Perspektive. Datumsfilter, laufender Status, fehlende Perspektiven und Unterbrechungen sind sichtbar. Alle bisherigen Funktionen bleiben enthalten.

**[Bedienung, Speicher und Grenzen: PRESENCE_LOG.md](PRESENCE_LOG.md)**. Bei vorhandener `PRESENCE_ENABLED=true` beginnt die lokale Aufzeichnung nach dem Update automatisch; mit `PRESENCE_LOG_ENABLED=false` abschaltbar. Standardmäßig 30 Tage, höchstens 500 Einträge / 256 MiB Bilder. Daten liegen unter `data/presence/` auf dem Mac mini. Keine Namen, keine individuelle Personenverfolgung und keine Ton-/Videoaufnahmen. Jeder erlaubte App-Client im LAN/VPN kann auch das Journal sehen.

**Update auf dem Mac mini:** alte Instanz beenden, neue ZIP in neuen Ordner entpacken, `.env`, `certs/`, **`data/`** und gegebenenfalls `services.json` übernehmen. Dort `npm run devices:setup`, `npm run presence:setup`, `npm run presence:usb:setup` und bei Mikrofon-Nutzung `npm run presence:audio:setup`, dann `npm start`. MacBook-Umgebungen nicht kopieren. Bestehende UIDs, Zugangsdaten und URLs bleiben gültig. Browser vollständig neu laden. [Alle Update-Hinweise](UPGRADE.md).

---

# iDrac_management v0.18 · Kameras und Live-Rückblick

Devices enthält **Lichter / Kameras**: Tablet und Logitech mit eigenem Livefenster, rollendem 30-Sekunden-Rückblick, Zeitregler, Pause und Vollbild. Schwebende Glas-Vorschauen im Zimmer sind mit den modellierten Kamerapositionen verbunden; per „Kameras ▣“ ausblendbar. Auf Handys stehen die vollständigen Fenster über die Geräteauswahl bereit.

**[Einrichtung, Bedienung und Grenzen: CAMERA_VIEW.md](CAMERA_VIEW.md)**. Auf dem Mac mini alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen. Im neuen Ordner `npm run devices:setup`, `npm run presence:setup`, `npm run presence:usb:setup` und bei bisheriger Mikrofon-Nutzung `npm run presence:audio:setup`, dann `npm start`. Bestehende UIDs und Zugangsdaten behalten. Bei erneut erforderlicher Freigabe die vorhandenen `presence:usb:authorize` / `presence:audio:authorize` verwenden.

Bei aktivierter Personenerkennung ist die Ansicht standardmäßig verfügbar; `CAMERA_VIEW_ENABLED=false` kann sie separat abschalten. Standard 5 Bilder/s und 64 MiB Puffer pro Kamera, keine Tonspur; dauerhafte Anwesenheitsbilder werden seit v0.19 separat im Journal gespeichert. Der Rückblick baut sich nach dem Start erst auf. Gemeinsame Quellen für Vorschau und Erkennung, weiterhin LAN/VPN, kein zusätzlicher Login oder Internet-Port. Alle bisherigen Funktionen bleiben enthalten.

---

# iDrac_management v0.17 · Dein gemessener Raum

Zimmer neu aufgebaut anhand deiner sieben Fotos und Maße: **3,60 × 3,20 m**, Bett **2 × 1 m**, Kniestock **1,10 m**. Bettkästen, breiter Schrank mit Tablet, Arbeitsplatz, Wandablage/Spiegel, Leinwand und Heizkörper sind neu proportioniert. Gesamthöhe und weitere Möbelmaße bleiben geschätzt. Das Raumkino unter `/room` und alle bisherigen Funktionen bleiben enthalten. [Raumdetails](ROOM.md).

Personenerkennung: Oberkörper plus zusätzliche lokale Körperposen-Prüfung; bei dunklen Bildern moderater zweiter Analyseversuch. Das optionale Anwesenheitsjournal speichert seit v0.19 Momentaufnahmen; siehe PRESENCE_LOG.md. Optional unterstützt ein **Mikrofon am Mac mini** kurze Erkennungslücken durch reine Pegelwerte; Geräusche allein schalten kein Licht ein. [Mikrofon einrichten](AUDIO.md).

**Auf dem Mac mini:** alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen. `npm run devices:setup`, **erneut `npm run presence:setup`**, dann `npm start`. Kein neuer Pflichtwert; Audio bleibt standardmäßig aus. Bei zuvor expliziten Kamerakoordinaten die drei neuen Werte aus [UPGRADE.md](UPGRADE.md) übernehmen. WallPanel-Adresse bleibt beispielsweise `http://10.0.10.7:3100/room`.

Für optionales Audio dort `npm run presence:audio:setup`, `npm run presence:audio:authorize`, `npm run presence:audio:check`; erst danach in `.env` aktivieren. Der Eingang muss auf dem Mac mini unter „Ton → Eingabe“ erscheinen. Die MacBook-Testumgebung wird nicht auf den Mac mini kopiert.

**Zweite Kamera:** Logitech per USB am Mac mini wird zusätzlich unterstützt. Auf dem Mac mini `npm run presence:usb:setup`, `npm run presence:usb:list`, `npm run presence:usb:authorize`; die genaue UID lokal setzen und `npm run presence:usb:check` ausführen. Danach optional `PRESENCE_USB_ENABLED=true`. Eine positive Sichtung reicht, Abwesenheit braucht beide gültigen Bilder. Blickrichtung quer in die Raummitte ist grob voreingestellt. **[Vollständige Einrichtung](CAMERA_USB.md)**.

---

# iDrac_management v0.16 · Raumkino

Neue automatische Zimmeransicht unter **`/room`**: langsame durchgehende Kamerafahrt, große Uhrzeit, Anwesenheitsstatus und frei schwebende Gerätenamen. Die Bedienung verschwindet nach kurzer Zeit; ein geschätzter Personen-Nebel ist optional. **[Einrichtung für WallPanel / Mac mini](ROOM_DISPLAY.md)**.

Die Kamera peilt jetzt ein frisches Bild pro Sekunde an. Keine Bilder werden gespeichert. Die grobe Position aus dem Kamerabild ersetzt keinen 3D-Scan oder eine vermessene Raumortung. Bestehende Funktionen und die Lichtautomatik bleiben erhalten.

ZIP auf den Mac mini kopieren, alte `.env`, `certs/` und `data/` übernehmen. Im neuen Ordner `npm run devices:setup` und **erneut `npm run presence:setup`** ausführen, dann `npm start`. Für WallPanel beispielsweise `http://10.0.10.7:3100/room` als Startadresse verwenden, wenn dies weiterhin die Mac-mini-IP ist. Keine neuen Pflichtvariablen; die bisherige Kamera-Freigabe bleibt gültig.

---

# iDrac_management v0.15 · Raum & Präsenz

**Update auf deinem Mac mini:** ZIP dort entpacken, bisherige `.env`, `certs/` und `data/` übernehmen. Tapo im neuen Ordner mit `npm run devices:setup` einrichten. `npm start` startet die App wie bisher. Die neue Kameraerkennung ist optional; alte Konfigurationen bleiben gültig.

Das Zimmer wurde nach deinen neuen Fotos korrigiert: längerer Grundriss, quer gedrehtes Bett, niedrigeres Regal/Spiegel und bessere Einsicht. [Raumansicht](ROOM.md).

Neu: lokale Apple-Vision-Personenerkennung im Backend mit WiZ-/Tapo-Automatik. Zwei Personensignale schalten ein; zehn Sekunden gültige Abwesenheit dimmen, anschließend wird ausgeschaltet. Manuelle Bedienung pausiert die Automatik. Kameraausfall schaltet kein Licht aus. **Einmal auf dem Mac mini `npm run presence:setup` ausführen**, danach [CAMERA.md](CAMERA.md) für Beobachtung und Freigabe befolgen. Der Tablet-Stream und die lokale Bildauswertung wurden abschließend erfolgreich vom MacBook geprüft; positive Anwesenheit und echtes Lichtschalten danach auf dem Mac mini testen.

Alle bisherigen Funktionen bleiben enthalten. Die ZIP enthält keine Zugangsdaten, CA-Dateien, Fotos, virtuelle Python-Umgebung oder kompilierten Erkennungshelfer. Das MacBook ist Entwicklungsgerät; Einrichtung, Hintergrundbetrieb und Gerätezustände gehören auf den Mac mini. Das vorhandene LaunchAgent-Beispiel muss auf dessen neuen Projektpfad zeigen.

---

# Vorhandene Funktionen

Vollständige lokale Web-App für Dell PowerEdge R720 / iDRAC7 und Proxmox VE auf deinem Mac mini M1. Node.js >=22, keine npm-Laufzeitabhängigkeiten, keine Cloud. Bestehende `.env`, CA-Datei, Secrets und Service-Links bleiben kompatibel.

## Neu in v0.14: Dein Zimmer im Observatorium

**Devices → Zimmer** zeigt ein drehbares 3D-Modell nach deinen Fotos: Dachschräge, Bett, Fenster/Heizkörper, Arbeitsplatz mit zwei Monitoren, Regal, Leinwand/Lowboard und Wolkendecke. WiZ verläuft an den Fußleisten, Tapo hängt mittig; bestätigte Lichtfarben färben die Darstellung. Draufsicht, Decken-Schalter, vergrößerter Raumfokus und der bisherige Kosmos bleiben verfügbar. Proportionen sind geschätzt; Originalfotos sind nicht enthalten. Details: **[ROOM.md](ROOM.md)**.

Die bestehende .env bleibt kompatibel. Alle Steuerungen, die WiZ-/Tapo-Korrekturen aus v0.13.1 und die vier Hauptkategorien bleiben erhalten. Die Kamera-Frage ist in **[CAMERA.md](CAMERA.md)** dokumentiert; die lokale Personenerkennung ist seit v0.15 enthalten.

## Korrektur v0.13.1: WiZ und Tapo

WiZ-Farbe/Helligkeit verwenden jetzt gültige RGB-Parameter. Tapo L530 unterstützt das von deiner Lampe gemeldete TPAP-Protokoll mit einem neuen Helfer; Farbe, Helligkeit und Weißtemperatur wurden an den echten Geräten bestätigt. Deine `.env` bleibt kompatibel. **Im aktualisierten Projekt einmal `npm run devices:setup` ausführen**, danach den Server neu starten und den Browser vollständig neu laden. Reine Helligkeitsänderungen behalten den bisherigen Farb-/Weißmodus.

## Neu in v0.13: Devices

**Kosmos → Devices** oder `/live?chapter=devices&presentation=observatory`: eigene abstrakte räumliche Lichtinstallation. WiZ als tiefer Lichtorbit, Hue als schwebende Wolkenschicht, Tapo als zentraler Lichtkern. Gemeldete Farben und Helligkeit färben die Objekte; unbekannte/ausgeschaltete Lichter bleiben neutral. Kein Raumgrundriss.

- WiZ unter 10.0.10.19: lokale Statusabfrage, Ein/Aus, Farbe und Helligkeit.
- Tapo L530 unter 10.0.10.39: lokale KLAP-/TPAP-Anbindung mit optionalem Python-Helfer und deinen serverseitigen Tapo-Zugangsdaten; zusätzlich Weißtemperatur.
- Hue: nach deiner Angabe nur Bluetooth. Sichtbar mit unbekanntem Status, keine vorgetäuschte Farbe oder Steuerbarkeit.
- Bedienfeld mit Farbauswahl, Farbpunkten, Reglern, Bestätigung des gemeldeten Zustands, lesendem Modus und Fehler-/Ladezuständen. Vier Hauptkategorien und alle bisherigen Funktionen erhalten.

**Einrichtung: [DEVICES.md](DEVICES.md)**. Für Lichtaktionen `DEVICES_ACTIONS_ENABLED=true` ergänzen. Nur für Tapo `npm run devices:setup` und die lokalen Anmeldedaten erforderlich. Die übrige App bleibt ohne neue Laufzeitabhängigkeiten startbar.

## Korrektur in v0.12.2

Dezente Beschriftungen direkt an den Sternen: **11–14 px**, ausgewählte Namen **12–15 px**. Bei Full HD ungefähr **13/14 px**; auf dem Handy **11/12 px**. Die kräftigen, großen Namen aus v0.12.1 wurden durch normale Schriftstärke, schmale Abstände und einen zurückhaltenden Hintergrund ersetzt. Die Beschriftungen sind etwas größer und kontrastreicher als die ursprünglichen 8 px.

Die Platzierung berücksichtigt weiterhin echte Textmaße und vermeidet Überlagerungen. Alle bisherigen Funktionen und die schwebenden Story-Infos bleiben erhalten. Keine neue Einstellung nötig.

## Neu in v0.12

- Größere schwebende Dateinamen und Metadaten: auf einem 1280-Pixel-Monitor etwa 36 px Titel und 13 px Werte, auf dem Handy 28/12 px. Hellerer Text, klarerer Kontrast, mehr Platz für Pfade und ein Layout für Hoch-/Querformat.
- Durchgehender Flug zur nächsten Datei: Abflug und Anflug teilen sich eine einzige Kurve durch die Sternwolke. Am Wechselpunkt bleibt die Bewegung erhalten. Die ruhige Lesephase beträgt weiterhin einen großen Teil der 18 bzw. 12 Sekunden.
- Kamera und Dateitour teilen denselben Takt. Interaktionen und Tab-Rückkehr erzeugen keine zusätzliche Wartezeit; die Dateisuche hält den Flug an seiner aktuellen Position an. Größenwechsel funktionieren auch bei pausierter Fahrt.
- Feinere Sternhalos, zurückgenommener Nebel in Nahansichten, präzisere Nebelberechnung auf unterstützter Grafik. Automatische Qualität nutzt bei WebGL, mindestens 700 px Breite und höchstens 50.000 Dateien bis zu 60 Bilder/s. Größere Bestände bleiben bei 30; Sparmodus bleibt erhalten. Das sind Zielraten, keine Leistungsgarantie.

Alle bisherigen Funktionen einschließlich Editor, Ordnerästen, Energiejournal und Gerätesteuerung sind enthalten. Keine neue .env-Einstellung nötig. Einrichtung wie bisher; Update: **[UPGRADE.md](UPGRADE.md)**.

## Neu: dein eigener Editor

**/editor** ist die zusätzliche dunkle Ansicht für einen freigegebenen Projektordner: Dateibaum, zwölf Tabs, Grundsyntaxfärbung, Zeilennummern, Datei-Schnellsuche, Suchen/Ersetzen, neue Dateien/Ordner und Speichern mit ⌘S. Konfliktschutz und private vorherige Versionen schützen vor versehentlichem Überschreiben. Ein Einstieg liegt auf Home und im Datei-Atlas. Nur explizit freigegebene lokale UTF-8-Dateien lassen sich bearbeiten. Ohne EDITOR_ROOT bleibt der Editor deaktiviert; die bestehende .env bleibt kompatibel. **Einrichtung und macOS-Rechte: [EDITOR.md](EDITOR.md).**

**Normale Ordneransicht:** Ein angeklickter Ordner fächert seine Dateien und Unterordner als zusammenhängenden Ast auf. Weiche Übergänge und Linien zeigen die tatsächliche Verzeichniszuordnung. Alle erfassten Dateien des Asts bleiben sichtbar; bei großen Mengen werden nur die Kurven vereinfacht. Die automatische Datei-Galaxie mit Sternwolkenflug bleibt bestehen.

## OBSERVER · dein Live-Raum

**Seit v0.10:** Alle erfassten Dateien liegen gleichzeitig als einzelne Dateisterne in **einer gemeinsamen Galaxie**. Keine sichtbaren Dateiseiten mehr: direkt anklicken, zoomen oder die vollständige Liste durchsuchen und durchgehend scrollen. Neue Spiralstruktur mit hellem Sternenkern, Staubbändern, feinen Lichtpunkten und stabilen Sternpositionen. Im **Galaxie-Modus ✦** fliegt die Kamera automatisch auf einen Dateistern zu, hält die schwebenden Angaben in einer Nahansicht und gleitet durch die Sternwolke zur nächsten Datei. Alle bisherigen Management-, Energie- und Observer-Funktionen bleiben enthalten. Einrichtung: [OBSERVER.md](OBSERVER.md).

Neu ist die eigene Monitor-Subpage **`/live`**. Öffne in der App das Home-Menü → **Dein Server. Ein ganzes Universum.** oder Server → Monitor → **Auf deinem zweiten Monitor.** Der Raum öffnet sich in einem eigenen Tab. Direkte Adresse bei Standard-Port: `http://127.0.0.1:3100/live`.

1. Den Node-Server wie bisher starten und die Live-Seite im Browser öffnen.
2. Das Browserfenster auf den zweiten Monitor deines Mac mini ziehen.
3. **⛶ Vollbild** wählen. Bei Bedarf in den Raumeinstellungen **Bildschirm wach halten → Aktivieren** einschalten. Dafür braucht der Browser Unterstützung und HTTPS oder localhost; über die lokale Adresse auf dem Mac funktioniert die sichere Kontext-Ausnahme. Ohne Unterstützung bleiben die normalen Energie-/Displayeinstellungen des Mac zuständig.
4. **✦ / Taste G** startet die reine Datei-Galaxie. Unten lassen sich Dateien wechseln und die Fahrt pausieren und über ⌕ jede Datei suchen; die Leiste verschwindet bei Inaktivität. **G**, **Esc** oder **Zurück** beendet diesen Modus. Direktstart: `/live?presentation=story`. Eine vorhandene Dateiquelle wird verwendet; sonst erscheint ein Einrichtungszustand.
5. **AUTO EXPEDITION** laufen lassen: vier Kapitel mit wechselnden Perspektiven, Netzwerk-Analyse und optionalem Datei-Atlas. Kapitelwechsel alle 36 oder 55 Sekunden; innerhalb jedes Kapitels fährt die Kamera neue Objekte an.

`npm run live` oder `scripts/live.command` öffnet die lokale Live-Adresse im Standardbrowser des Mac und berücksichtigt den PORT aus deiner .env. Der Backendserver muss bereits laufen. Es wird keine zweite Serverinstanz gestartet und kein Systemdienst eingerichtet.

### Zwei Szenen, drei Lichtstimmungen

- **Galaxie:** prozedurale Spiralnebel, Sternfelder, leuchtende Kerne, Verbindungslinien und fließende Impulse. Die Kamera fährt näher an einzelne Ressourcen heran.
- **Neural:** räumliche Knoten, verzweigte Filamente und wandernde Lichtimpulse.
- **Aurora**, **Nebula** und **Monochrom** ändern die Lichtstimmung. Die normale Management-App behält ihren schwarz-weißen Glass-Stil.
- **HUD** blendet die Messanzeigen für eine reine Kinoansicht aus. Bewegung lässt sich separat pausieren; die Messabfragen laufen dabei weiter. Mausziehen dreht den Raum, das Mausrad zoomt. Über **Ressource wählen** fokussierst du gezielt einen Gast oder Node.

Die wesentlichen Knoten stehen für R720, sichtbare Proxmox-Nodes und Gäste. Verbindungen zeigen die logische Zuordnung. Die Szene ist bewusst eine künstlerische Darstellung. Sie misst keinen einzelnen Netzwerkimpuls und analysiert kein neuronales Netz. Netzwerkzahlen stammen dagegen aus den separat benannten echten Messquellen. Lichtimpulse, Nebel und Flugbewegungen sind visuelle Effekte.

### Echte Daten und ehrliche Zustände

CPU wird nach logischen Kernen der aktiven Proxmox-Nodes gewichtet, RAM aus deren Ressourcen berechnet. Leistung und Temperatur kommen aus dem bestätigten iDRAC-Messfenster; Tagesverbrauch und Kosten aus dem vorhandenen Energiejournal. Das Signal-Journal zeigt beobachtete Statuswechsel und gelegentlich eine tatsächlich empfangene Momentaufnahme. Es erzeugt keine erfundenen Terminalmeldungen. Im Demo-Modus ist die Datenquelle ausdrücklich als simuliert gekennzeichnet.

**Server aus:** Ambientansicht läuft weiter, Leistung bleibt leer und die Energiezählung pausiert. Die Energie-Korrektur aus v0.6.2 ist vollständig enthalten. **Unbekannt/veraltet:** Werte werden nicht als aktuell ausgegeben; der Raum bleibt als Ambientansicht offen. Fehlgeschlagene Abfragen werden mit wachsendem Abstand wiederholt. Ein einzelner Integrationsausfall lässt die verfügbaren Werte der anderen Integration sichtbar.

Der Raum ist lesend und führt keine Server- oder Gastaktionen aus. Alle bisherigen Aktionen bleiben in der normalen App mit ihren Bestätigungen erreichbar. Die Hauptnavigation behält genau vier Kategorien.

### Für längeren Betrieb

WebGL rendert die räumliche Szene ohne externe Bibliotheken, Fonts, Videos oder CDN. Ohne funktionierende Grafikbeschleunigung wird automatisch eine einfachere Canvas-Ansicht verwendet. **Ausgewogen** begrenzt die Darstellung auf ungefähr 30 Bilder/s und passt Partikelzahl sowie Auflösung an; **Sparsam** reduziert weiter. **Detailreich** nutzt mehr Grafikleistung und versucht bis zu 60 Bilder/s. Die tatsächlich erreichte Bildrate hängt von Browser, Auflösung und Gerät ab.

In einem unsichtbaren Tab stoppen Grafik und lokale Abfragen; beim Zurückkehren werden aktuelle Daten angefragt. Die unabhängige Energieaufzeichnung des Node-Servers läuft weiter. Wiederholte Datenupdates verwenden dieselben Grafikpuffer, das Journal ist begrenzt und es gibt je Datenquelle nur eine laufende Abfrage. Die Statusabfrage nutzt den bestehenden Backend-Cache; der Raum startet keine zusätzlichen unabhängigen IPMI-Sammler.

Eine reduzierte Bewegungspräferenz startet den Raum ohne Kamerabewegung; über die Wiedergabetaste kannst du sie bewusst aktivieren. Das Wachhalten wird beim Verlassen des Tabs freigegeben und nach Rückkehr bei aktivierter Option neu angefordert. Browser oder Betriebssystem können es trotzdem beenden.

| Taste | Funktion |
| --- | --- |
| Leertaste | Bewegung pausieren / fortsetzen |
| A | Automatische Kamerafahrt |
| H | Messanzeigen ein-/ausblenden |
| F | Vollbild ein-/ausschalten |
| G | Galaxie-Modus mit schwebenden Datei-Angaben starten / beenden |
| ← / → | Vorherige / nächste Ressource |
| Esc | Dialog bzw. Galaxie-Modus schließen; Browser-Vollbild kann Esc zuerst abfangen |

Darstellungseinstellungen werden unter einer eigenen Browser-Einstellung gespeichert. Ein Link kann z. B. `?scene=neural&palette=mono&quality=eco&tour=1` enthalten. Ungültige Optionen werden ignoriert. Neue Look-Einstellungen verändern keine vorhandenen Browser-Favoriten, Notizen, Zugangsdaten oder Energieaufzeichnungen.

Im Raum werden maximal zehn Proxmox-Nodes und 48 Gäste mit eigenen Fokuspositionen dargestellt; die verfügbare Gesamtzahl wird separat angezeigt. Weitere Ressourcen bleiben in der normalen App erreichbar. Das ist eine Darstellungsgrenze für flüssige Animation, keine Beschränkung deiner Proxmox-Installation.

## Start und Update

1. Alten Server beenden. Neues ZIP in einen eigenen Projektordner entpacken.
2. Deine bisherige `.env`, CA-Datei und gegebenenfalls Secret-Dateien / `services.json` übernehmen. Relative Pfade beziehen sich auf den neuen Projektordner; absolute Pfade prüfen. `.env` und Secret-Dateien mit `chmod 600` schützen.
3. Wenn bereits ein `data/`-Ordner existiert, **ebenfalls übernehmen**, damit Energieverlauf und Tarife erhalten bleiben. Ein abweichender `ENERGY_DATA_DIR` muss weiterhin auf denselben privaten Speicher zeigen.
4. Im Projektordner `npm start`, dann `http://127.0.0.1:3100` öffnen. Browser nach einem Update neu laden. Kein `npm install` und kein Build erforderlich. VS Code Live Server ersetzt das Node-Backend nicht.

`npm run demo` öffnet eine vollständige Simulation ohne Hardwarezugriff und ohne Lesen deiner .env/Secrets. Der Demo-Energiebereich enthält sieben Tage ausdrücklich simulierte Beispieldaten mit einem Beispieltarif von 0,35 €/kWh. Diese Daten liegen ausschließlich unter `data/demo-energy`, getrennt von echten Daten unter `data/energy`.

## Vier Bereiche, ein schneller Einstieg

Nach dem einmaligen Logo-Startbildschirm öffnet sich **Home**. Der Start bereitet Konfiguration, Module und Darstellung vor; iDRAC und Proxmox müssen dafür keine Messwerte liefern. Der Home-Bildschirm selbst löst keine Geräte-Statusabfrage aus. Die automatische Energieaufzeichnung auf dem Mac läuft unabhängig weiter.

Die untere Leiste enthält auf Mac, iPad und Handy genau vier unveränderliche Kategorieschaltflächen:

| Kategorie | Funktionen |
| --- | --- |
| **Home** | Startmenü; Verknüpfungen zu Monitor, Aktivitäten und Einstellungen. Einstellungen enthalten Verbindungen, Darstellung, Hinweise, Sicherung, Diagnose und Service-Link-Hilfe. |
| **Server** | Übersicht mit Leistungswerten, Verbindungen und Gästen; Unterbereiche Hardware und Monitor mit allen bisherigen Sensoren, Power-Aktionen, Systemereignissen, Diagrammen und Exporten. |
| **Dienste** | VMs, Container, Filter, Favoriten, Listen-/Kachelansicht, Nodes, Storage, Gastdetails, Konfiguration, Snapshots, Konsole, Notizen und bestätigte Aktionen. |
| **Energie** | Dauerhafte Verbrauchs- und Kostenauswertung, Zeiträume, Messprotokoll, CSV/JSON und Tarifverwaltung. |

Ein Klick wechselt sofort in die Kategorie. Nur dort erscheinen bei Bedarf lokale Platzhalter oder eine verständliche Fehlermeldung mit Wiederholung. Bereits geladene Statusdaten werden geteilt und während einer Aktualisierung weiter angezeigt; doppelte Anfragen werden zusammengeführt. Die Leiste enthält keine Ladeanimation und es gibt keinen erneuten Vollbild-Ladescreen beim Wechseln. Direkte Gastlinks und Browser-Zurück/Vorwärts bleiben verfügbar. Verlässt du einen Gastlink vor Ende seiner Abfrage, öffnet die verspätete Antwort kein unerwünschtes Detailfenster.

Die vier separaten Glaskacheln sind an die Referenz angelehnt: 12 Pixel Abstand, kleinere Kachelradien und eine weich gerundete Außenfläche. Die bisherige Leistenhöhe von 76 Pixeln bleibt erhalten; unten liegen nur 4 Pixel Abstand zum sichtbaren Bildschirmrand. Auf Geräten mit Home-Indikator wird stattdessen dessen größerer Sicherheitsabstand verwendet, ohne zusätzliche 12–14 Pixel darüber. Alle Funktionen bleiben über die neue Ordnung oder die Schnellsuche erreichbar.

## Energie: automatisch aufzeichnen und berechnen

Die neue Kategorie **Energie** zeigt Leistung in W und Energieverbrauch in **kWh**. Einmal deinen tatsächlichen Arbeitspreis unter Energie → Strompreis speichern eintragen. Danach erfolgen Berechnung, Protokollierung und Anzeige automatisch, gemeinsam für alle Bediengeräte.

Enthalten sind:

- Heute, letzte sieben Tage, Kalendermonat, Kalenderjahr, Gesamtzeitraum und frei gewählte Datumsbereiche.
- Verbrauch, tarifbezogene Kosten, mittlere Leistung und Zeit mit aktiven Gästen.
- Diagramme für kWh, Kosten oder mittlere Leistung; Stunden am heutigen Tag, Tagesbalken bei kurzen Zeiträumen, Monate bei Jahres-/Gesamtansicht. Diagramm mit Maus oder Pfeiltasten erkunden; genaue Zahlen stehen in der Verbrauchsliste.
- Dauerhafte Tagesliste mit Verbrauch, Kosten, Durchschnittsleistung und Messabdeckung. CSV mit Semikolon und deutschen Dezimalzahlen für Tabellenprogramme.
- Aufklappbares Messprotokoll mit Uhrzeit, Watt, berechnetem Intervall, kWh und aktiven Gästen; letzte 60 Messpunkte in der Website, bis zu 240 im API-Bericht.
- JSON-Export der gesamten gespeicherten Tagesauswertung, Tarife, Stundenwerte und letzten Messpunkte. Für eine vollständig wiederherstellbare Datensicherung den gesamten Datenordner sichern, nicht nur den Export.
- Aktivitätsgruppen „Gäste aktiv“, „Keine aktiven Gäste“ und „Aktivität unbekannt“. Gemeint ist jeweils der **Gesamtserververbrauch** während dieser Zeit, keine separat gemessene VM-Energie.

### Wann die Aufzeichnung läuft

Der **Node-Server auf dem Mac muss laufen**. Dann werden Geräte standardmäßig alle 30 Sekunden abgefragt, auch wenn kein Browser geöffnet ist. Zusätzliche Browserabfragen teilen sich den vorhandenen Status-Cache. Es werden keine parallelen Statuszyklen gestartet. Die Pause-Schaltfläche pausiert nur die Oberfläche und sperrt deren Steuerung; sie stoppt den Hintergrundsammler nicht.

Ein ausgeschalteter oder schlafender Mac, ein beendeter Node-Prozess oder ein nicht erreichbarer iDRAC unterbrechen die Messung. Der optionale LaunchAgent unter `scripts/` kann den Server nach der Benutzeranmeldung starten; Einrichtung siehe Betriebshinweise weiter unten. Die App installiert keinen Systemdienst selbst.

### Frischer Power-Status vor jeder Berechnung

Der Hintergrundsammler umgeht in jedem Energieintervall den Status-Cache der Oberfläche. Der echte IPMI-Adapter prüft `chassis power status` unmittelbar vor und nach der Sensorabfrage. Nur zwei bestätigte „on“-Antworten geben diesen Leistungswert für die Verbrauchsberechnung frei. Ein ausgeschalteter oder unbekannter Zustand, eine fehlgeschlagene Nachprüfung oder ein Einschalten während der Sensorabfrage geben keinen gültigen Verbrauchsmesspunkt. Auch wenn iDRAC in diesem Zustand weiterhin einen alten positiven Wattwert liefert, steigen kWh und Kosten nicht weiter.

Das Energiejournal prüft den Power-Status zusätzlich selbst. Zwischen zwei Punkten wird nur gerechnet, wenn beide gültige Wattwerte und bestätigten Status „on“ haben. Beim Ausschalten, unbekanntem Status und beim Wiederanlauf wird das Grenzintervall ausgelassen. Es gibt keine Hochrechnung über diese Zeit; erst zwei neue gültige Betriebsmessungen ergeben wieder Verbrauch. Damit kann der letzte Teil eines Abschaltintervalls fehlen, statt ausgeschaltete Zeit zu zählen.

Die Website zeigt **Server aus · Zählung pausiert** und den Power-Status im Messprotokoll. Die regelmäßigen Statusprüfungen laufen auf dem Mac weiter, um das Einschalten zu erkennen. Ein nicht erreichbarer iDRAC wird als unbekannt behandelt, niemals als sicher eingeschaltet. Laufende Abfragen werden weiterhin zusammengeführt; langsame Befehle können den tatsächlichen Abstand zwischen abgeschlossenen Messungen vergrößern.

Die Auswertung erfasst damit den Verbrauch während des bestätigten Serverbetriebs. iDRAC und Netzteile können auch bei ausgeschaltetem Host Standby-Strom benötigen; dieser wird nicht als Betriebsverbrauch gezählt. „Aus“ bedeutet deshalb nicht, dass am Stromanschluss physisch null Watt gemessen wurden. Die aktuelle Leistungsanzeige bleibt dafür leer.

**Bereits gespeicherte Tageswerte und Tarife bleiben erhalten.** Vor dem Update fälschlich gezählte Ausschaltzeiten werden nicht rückwirkend aus historischen Summen entfernt. Dafür müssten die vorhandenen Journale und Abschaltzeiten gesondert geprüft werden; keine automatische Löschung oder Schätzung.

### Was genau gerechnet wird

Für zwei gültige Wattwerte P₁ und P₂ im Abstand Δt Sekunden:

`Energie in kWh = ((P₁ + P₂) / 2) × Δt / 3.600.000`

Nur benachbarte, gültige Messpunkte mit Abstand bis zum 2,5-Fachen des größeren eingestellten Abfrageintervalls werden verbunden. Fehlende Werte, längere Lücken, rückwärts laufende Zeit und der erste Messpunkt nach einem Neustart werden nicht hochgerechnet. Eine echte Null ist ein gültiger Messwert. Ein fehlender Sensor wird niemals als null Watt behandelt.

Ein ausdrücklich benannter Gesamtleistungssensor wie `Pwr Consumption` wird verwendet. Einzelne Netzteil-Eingangswerte, Leistungsgrenzen oder unklar benannte Watt-Sensoren werden nicht als Gesamtverbrauch ausgegeben. Wenn kein eindeutiger Sensor vorliegt, meldet die App eine Messlücke. Die Sensorquelle erscheint an der aktuellen Leistung.

Bei Tages-, Stunden- oder Tarifgrenzen wird das Intervall aufgeteilt. Voreinstellung ist `Europe/Berlin`, einschließlich 23-/25-Stunden-Tagen bei Zeitumstellungen. Doppelte Stunden behalten ihre verschiedenen UTC-Abstände. Die Messabdeckung zeigt erfasste Zeit im Verhältnis zum gewählten Zeitraum; Tage vor der ersten Installation können deshalb leer sein. Das ist keine Nullverbrauchsmessung.

Die Zuordnung zur Gastaktivität verwendet den zuletzt bekannten Gaststatus zwischen zwei Leistungsmessungen. Das ist eine zeitliche Zuordnung des Gesamtverbrauchs, keine verursachungsgerechte Verteilung auf einzelne VMs.

### Strompreis und Kosten

Im echten Betrieb ist zunächst **kein Preis gesetzt**. kWh werden trotzdem ab der ersten vollständigen Messung aufgezeichnet. Kosten entstehen in der Auswertung erst für Intervalle mit bekanntem Tarif. Ein neuer Preis gilt ab dem Speichern; vorhandene Kosten werden nicht rückwirkend umgeschrieben. Überquert ein Messintervall einen Tarifwechsel, wird es geteilt. Der Tarifverlauf steht unter dem Formular.

Fehlt für einen Teil des Zeitraums ein Tarif, sind die Kosten entsprechend unvollständig und gekennzeichnet. Keine Grundgebühr, Steuernachberechnung, Tageshochrechnung oder Schätzung fehlender Messzeiten. Im kurzen Monitor-Livefenster bleibt die Kostenschätzung mit dem aktuellen Preis verfügbar; historische tarifgenaue Werte stehen im Energiejournal.

IPMI-Sensorwerte und zeitliche Zwischenrechnung sind Näherungen. Für eine präzise Abrechnung einen geeigneten externen Stromzähler verwenden.

## Daten auf dem Mac

Standard: `data/energy/`, im Demo-Modus `data/demo-energy/`. Ordner sind für deinen Benutzer geschützt; Dateien werden mit Modus 600 geschrieben. Dieser Bereich wird nicht als Website ausgeliefert.

| Datei | Inhalt |
| --- | --- |
| `readings-YYYY-MM-DD.jsonl` | Angehängte Messpunkte und bereits berechnete Intervalle; Dateiname nach UTC-Datum. Standardmäßig 90 Tage aufbewahrt. |
| `totals.json` | Dauerhafte Tagesaggregate, Stundenwerte der letzten acht Tage und letzte Messpunkte. Checkpoint spätestens alle fünf Minuten bzw. beim sauberen Beenden. |
| `totals.json.bak` | Vorheriger gültiger Checkpoint. Bei defektem Hauptaggregat wird daraus und dem Journal wiederhergestellt. |
| `tariffs.json` | Gespeicherte Tarifänderungen mit Zeitpunkten. |
| `writer.lock` | Schutz gegen zwei schreibende Instanzen im selben Datenordner. |

Jeder Messpunkt wird vor dem Übernehmen in die Anzeige im Journal gespeichert und synchronisiert. Nach einem Neustart werden nach dem letzten Checkpoint geschriebene Journaleinträge nachgelesen. Ein unvollständiger letzter Eintrag nach einem Absturz wird mit Hinweis verworfen. Beschädigte Einträge in der Mitte oder nicht lesbare Aggregate werden nicht stillschweigend zurückgesetzt: Die Energieansicht meldet den Fehler, während andere App-Funktionen nutzbar bleiben.

Tagesaggregate werden dauerhaft behalten. Rohjournale werden nach der Aufbewahrungszeit bereinigt; die Tagesauswertung bleibt erhalten. Beim Update den Datenordner mitnehmen. Vor manuellen Dateiarbeiten oder einer vollständigen Sicherung den Server beenden. Eine Sperrdatei nur entfernen, wenn sicher keine App-Instanz mehr auf diesen Datenordner zugreift.

Optionale neue `.env`-Werte, alle mit funktionierenden Standardwerten:

```dotenv
ENERGY_POLL_SECONDS=30
ENERGY_TIMEZONE=Europe/Berlin
ENERGY_RETENTION_DAYS=90
ENERGY_DATA_DIR=
```

`ENERGY_POLL_SECONDS`: 5–300 Sekunden. `POLL_SECONDS` steuert weiterhin den Status-Cache und die Browseraktualisierung. Die Zeitzone beim Anlegen des Speichers wählen und für vorhandene Aggregate beibehalten. Zum Zeitzonenwechsel einen neuen, leeren Datenordner verwenden; bestehende historische Tagesgrenzen werden nicht still geändert. Der frei gewählte Zeitraum ist auf zehn Jahre begrenzt; der JSON-Export enthält alle gespeicherten Tage.

## Mehr Spielraum fürs Design

Unter Home → Einstellungen → **Dein Look** stehen die neutralen Glasnuancen Graphit, Silber und Platin zur Wahl. Oberfläche, Diagramme und Statusflächen bleiben konsequent schwarz-weiß. Lichtkanten und zeigerabhängige Reflexionen geben den Flächen Tiefe. „Sanft lebendig“ erlaubt ruhige Bewegungen in dekorativen Elementen; „Ruhig“ hält sie an. Die Kategorieschaltflächen bleiben immer ohne Ladeanimation. Reduzierte Bewegung/Transparenz und höherer Kontrast werden berücksichtigt. „Weniger Transparenz“ bleibt verfügbar. Alte Look-Einstellungen und Browser-Sicherungen lassen sich weiterverwenden und werden als entsprechende neutrale Glasnuance dargestellt.

Look, Favoriten, VM-Notizen und Oberflächeneinstellungen bleiben lokal in deinem Browser und können über die vorhandene Browser-Sicherung übertragen werden. Energiedaten und Strompreis liegen hingegen zentral auf dem Mac und sind auf allen Geräten gleich.

## Bestehende Funktionen und Einrichtung

Private Web-App für Dell PowerEdge R720 / iDRAC7 unter 10.0.10.150 und Proxmox VE unter https://10.0.10.100:8006. Der Node.js-Backendserver läuft auf dem Mac mini M1, die responsive Oberfläche im Browser auf Mac, iPad und Handy. Keine npm-Laufzeitabhängigkeiten, externen Fonts, CDN oder Cloud-Verbindung.

**Bereits eingerichtet? [UPGRADE.md](UPGRADE.md) beschreibt den Umstieg. Die alte .env ist vollständig kompatibel.**

## Schnellstart

1. ZIP entpacken und Projektordner in VS Code öffnen.
2. Node.js 22 oder neuer (vorzugsweise eine unterstützte LTS-Version) und ipmitool bereitstellen. Mit vorhandenem Homebrew: `brew install node ipmitool`.
3. Für eine Ersteinrichtung `.env.example` nach `.env` kopieren und `chmod 600 .env` ausführen. Bestehende .env stattdessen direkt übernehmen.
4. Lokal IDRAC_PASSWORD eintragen. IPMITOOL_PATH muss zum Ergebnis von `command -v ipmitool` passen; auf Apple Silicon meist `/opt/homebrew/bin/ipmitool`.
5. `npm start` ausführen. Kein `npm install` nötig.
6. http://127.0.0.1:3100 öffnen. Zum Beenden Ctrl+C.

Node.js wird benötigt; VS Code Live Server allein reicht nicht. Änderungen an .env benötigen einen Backend-Neustart. Alternativ `zsh scripts/start.command` oder die VS-Code-F5-Konfiguration verwenden. Das Startskript legt bei fehlender .env eine geschützte Vorlage an und beendet sich zur Konfiguration.

Zum gefahrlosen Ausprobieren: `npm run demo`. Die Demo liest keine .env und keine Secret-Dateien, bindet nur an Loopback und verwendet ausschließlich simulierte Geräte. Deutlicher Demo-Banner. Alternativ `zsh scripts/demo.command`. Mit `PORT=3101 npm run demo` einen anderen lokalen Port verwenden.

## Liquid Glass

Die schwarze Oberfläche hat schwebende Glas-Navigation, transparente Detail- und Bestätigungsdialoge, Lichtkanten und sanfte Übergänge. Messwerte bleiben auf dunklen Karten. Der Effekt ist eine CSS-Umsetzung, inspiriert von Liquid Glass; keine native Apple-Komponente.

Unter **Home → Einstellungen → Darstellung** kannst du zwischen Liquid Glass und Weniger Transparenz wählen. Die Wahl wird mit deinen Favoriten im selben Browserprofil gespeichert. Keine Synchronisierung zwischen Geräten. Reduzierte Bewegung/Transparenz und erhöhter Kontrast werden bei Browserunterstützung per CSS berücksichtigt. Ohne Hintergrundunschärfe-Unterstützung gibt es deckende Flächen. Die Glasflächen haben dunkle Unterlagen für gut lesbare Texte; schwächere Geräte können die deckende Darstellung verwenden.

## Enthaltene Funktionen

- iDRAC-Power-Status, Einschalten und ACPI-Soft-Shutdown; optionale harte Aktionen.
- Hardware-Sensoren, Temperaturen, Lüfter, Watt, diskrete Rohwerte, Controller-Infos und letzte 20 Systemereignisse.
- Proxmox-Nodes, CPU, RAM, Uptime, Load Average, Gäste und Storage.
- VM-/LXC-Karten mit Suche, Filtern, Sortierung und Favoriten.
- Detailfenster mit aktuellem Ressourcenstatus, CPU-Stundenverlauf, Netzwerkinfos, ausgewählter Konfiguration und vorhandenen Snapshots.
- Starten, Herunterfahren und Neustarten von Gästen mit Bestätigung und Proxmox-Auftragsstatus.
- Gastbezogene Web-Konsole in eigenem Proxmox-Tab und optionale Webdienst-Links.
- Lokales Audit-Protokoll und Diagnose-Download ohne Dashboard-Secrets oder CSRF-Token. Die Diagnose enthält lokale Netzwerk-/Hardwaredaten; vor dem Weitergeben prüfen.
- LAN-/VPN-Schutz, serverseitige Secrets, Demo, Web-App-Manifest/Icons und Mac-Startskripte.

Alle Funktionen aus 0.5 bleiben erhalten. Keine VM-Löschung, Migration, Snapshot-Wiederherstellung, Lüftermanipulation oder Firmware-Änderungen. Konfiguration und Snapshots sind lesend. Aus Gastkonfigurationen werden nur ausgewählte Felder übertragen: keine Cloud-Init-Passwörter, SSH-Schlüssel oder freien Startargumente.

## iDRAC-Aktionen

Echter Betrieb startet im Lesemodus. Für Einschalten und Soft-Shutdown nach erfolgreicher Verbindung `ACTIONS_ENABLED=true` setzen und neu starten. Harte Aktionen off/reset/cycle benötigen zusätzlich `ALLOW_HARD_POWER=true`. Sie können Datenverlust verursachen; standardmäßig gesperrt.

Soft-Shutdown sendet `chassis power soft`. Ob der Host und alle Proxmox-Gäste sauber stoppen, hängt von ACPI, Betriebssystem und Gastkonfiguration ab. Kein automatischer harter Fallback. Jede Aktion benötigt die Eingabe R720 oder der Gast-ID, gilt einmalig für 60 Sekunden und ist zielgebunden. Aktionen werden einzeln gesendet; mindestens 10 Sekunden Sperre. Angenommen bedeutet nicht abgeschlossen. Bei Timeout zunächst Gerätestatus prüfen und nicht blind erneut senden.

## Proxmox / Token-Rechte

Proxmox ist optional. Ohne Token bleibt iDRAC nutzbar. In Proxmox eine eigene Service-Identität und einen API-Token mit Privilege Separation anlegen. In .env eintragen:

```dotenv
PVE_URL=https://10.0.10.100:8006
PVE_TOKEN_ID=dashboard@pve!mac-mini
PVE_TOKEN_SECRET=
PVE_ACTIONS_ENABLED=false
```

Benutzer/Token sind Beispiele. Das tatsächliche Secret lokal eintragen; niemals im Browser oder in URL-Parametern speichern. Benutzer UND Token benötigen passende ACLs. PVEAuditor auf `/` mit Vererbung gewährt clusterweiten Lesezugriff. Bei engerem Bedarf Rechte auf Nodes, Gäste und Storage begrenzen. Für Gast-Power-Aktionen zusätzlich VM.PowerMgmt auf gewünschten `/vms/ID`-Pfaden vergeben und PVE_ACTIONS_ENABLED=true setzen. Keine pauschalen Administrator-Rechte erforderlich.

Leere Ressourcenlisten können fehlende Rechte bedeuten, auch wenn die Verbindung erfolgreich ist. Für VM-IP-Adressen QEMU Guest Agent im Gast installieren, in Proxmox aktivieren und die Informationsabfrage erlauben. Aktuelle PVE-Versionen verwenden dafür VM.GuestAgent.Audit; für ältere Versionen API Viewer prüfen. Fehlende Zusatzrechte blockieren nicht die Basisdetails; Warnungen werden angezeigt.

Die Web-Konsole öffnet direkt den ausgewählten Gast in Proxmox. Dein dort interaktiv angemeldeter Benutzer benötigt VM.Console auf dem Gast. API-Tokens ersetzen diesen Login nicht. Bei Bedarf zuerst direkt auf Proxmox anmelden, dann die Konsole erneut öffnen. Bestehende PVEAuditor-Rechte beibehalten.

## Proxmox-Zertifikat

TLS-Prüfung ist standardmäßig aktiv. Die öffentliche Proxmox-CA über einen vertrauenswürdigen SSH-/SCP-Zugang vom Host nach `certs/pve-root-ca.pem` kopieren. Quelle auf Proxmox: `/etc/pve/pve-root-ca.pem`. Keine privaten Schlüssel kopieren.

```dotenv
PVE_CA_FILE=certs/pve-root-ca.pem
PVE_TLS_INSECURE=false
```

Das Serverzertifikat muss außerdem zur Ziel-IP passen (IP-SAN). Eine CA-Datei allein behebt keinen Namensfehler. PVE_TLS_INSECURE=true ist eine sichtbare LAN-Kompatibilitätsausnahme: verschlüsselt, aber ohne Identitätsprüfung. Besser Zertifikat/CA korrigieren. Keine globale NODE_TLS_REJECT_UNAUTHORIZED=0-Einstellung verwenden.

PVE_CA_FILE richtet nicht automatisch Browser-Vertrauen ein. Der direkte Proxmox-Konsolentab benötigt ein im Browser/OS vertrauenswürdiges Zertifikat oder die vertrauenswürdig importierte Proxmox-CA. Die App umgeht keine Browserwarnungen.

## iPad, Handy und VPN

Dem Mac eine feste IP/DHCP-Reservierung geben. Beispiel 10.0.10.20 durch seine tatsächliche Adresse ersetzen:

```dotenv
BIND_HOST=0.0.0.0
ALLOWED_HOSTS=localhost:3100,127.0.0.1:3100,10.0.10.20:3100
ALLOWED_CIDRS=127.0.0.1/32,10.0.10.0/24
```

Backend neu starten und http://10.0.10.20:3100 auf dem Bediengerät öffnen. Der Mac muss eingeschaltet bleiben; dessen Ruhezustand bei Bedarf passend konfigurieren. Für VPN die tatsächlichen privaten IPv4-VPN-Clientbereiche und den Zielhost mit Port freigeben; VPN-ACLs auf vertrauenswürdige Geräte begrenzen. Remote-IPv6 wird abgewiesen, IPv4-mapped IPv6 unterstützt.

Safari → Teilen → Zum Home-Bildschirm bietet eine App-Verknüpfung. Installationsmöglichkeiten hängen vom Browser ab; automatisch angebotene PWA-Installation benötigt HTTPS oder localhost/Loopback. Manifest und Icons sind enthalten. Keine Offline-Steuerung und kein Service Worker.

## Service-Links

Optional services.example.json nach services.json kopieren, Beispiel-IPs und IDs auf deine tatsächlichen Dienste ändern und `SERVICES_FILE=services.json` ergänzen. Backend neu starten. Jeder Eintrag enthält vmid, label und url; node und type sind optional. Nur private IPv4-HTTP(S)-Ziele ohne URL-Zugangsdaten, Query oder Fragment. Der Server ruft die Links nicht ab; sie werden im Browser geöffnet. Das Bediengerät muss diese Dienste erreichen können. Im Demo-Modus werden Links nicht verbunden.

## Sicherheitsmodell

Kein zusätzlicher UI-Login: Jeder zugelassene LAN-/VPN-Teilnehmer kann lesen und bei gesetzten Flags steuern. Netzgrenzen sind deshalb entscheidend. CIDR, Host-/Origin-Prüfung und CSRF schützen nicht gegen einen bereits zugelassenen böswilligen Teilnehmer. Keine Router-Portfreigabe ins Internet.

- Exakte Host-Allowlist; keine Wildcards oder CORS. Forwarded-Header werden nicht vertraut.
- Schreibzugriffe benötigen gleichen Origin, JSON, CSRF-Header und einmalige Bestätigung. Größen-/Zeitlimits und 180 Requests/Minute pro IP.
- Feste Befehlsliste. ipmitool wird ohne Shell gestartet; Passwort nur in Kindprozess-Umgebung mit -E, nicht in Prozessargumenten. Den Mac-Account schützen: gleicher OS-Benutzer/root kann Prozesse auslesen.
- .env und separate Secret-Dateien benötigen chmod 600. IDRAC_PASSWORD_FILE und PVE_TOKEN_SECRET_FILE haben Vorrang; sie enthalten nur das jeweilige Secret. Relative Pfade beziehen sich auf den Projektordner. Prozess-Umgebungsvariablen überschreiben .env-Werte.
- .env verwendet KEY=value mit optionalen äußeren Anführungszeichen; keine Variablenexpansion, Inline-Kommentare oder Escape-Verarbeitung.
- Nur fest freigegebene öffentliche Dateien werden ausgeliefert; keine .env, Serverdateien, services.json oder Logs.
- CSP, Frame-Sperre, nosniff und bereinigte Fehler. Im Browser werden nur die beschriebenen lokalen Einstellungen, Favoriten und Notizen gespeichert, keine Dashboard-Zugangsdaten.
- Audit in logs/audit.jsonl, chmod 600, Rotation bei ca. 1 MB mit einer Vorversion. Enthält Zeit, IP, Ziel und Ergebnis, keine Dashboard-Secrets. Intent wird vor dem Befehl gespeichert; bei Audit-Schreibfehler wird dieser nicht gesendet. Kein manipulationssicheres Mehrbenutzer-Audit.

Der eingebaute Server verwendet HTTP. Zugangsdaten zu iDRAC/Proxmox bleiben serverseitig, aber LAN-HTTP-Dashboarddaten und Steuerung sind unverschlüsselt. Für nicht vertrauenswürdiges WLAN VPN oder korrekt eingerichtetes HTTPS-Frontend verwenden. Bei Reverse-Proxy Backend an Loopback halten und Clientzugriff am Proxy mit Firewall/VPN-ACLs begrenzen. Der Server sieht den Proxy als Client; die CIDR-Prüfung unterscheidet dort keine externen Teilnehmer mehr. Original-Host/Origin konsistent weiterreichen und dessen host:port ausdrücklich freigeben.

## Betrieb und Fehlersuche

Statusabfragen werden zusammengeführt und für POLL_SECONDS (Standard 15 s) gecacht; Aktualisieren liefert den Backend-Snapshot. IPMI-Abfragen laufen innerhalb eines Statuszyklus nacheinander. COMMAND_TIMEOUT_MS gilt pro Befehl (Standard 15 s); der Browser wartet bis zu fünf Befehls-Timeouts plus 10 s. Hintergrund-Tabs pausieren ihre eigenen Abfragen. Der Node-Server fragt den Gerätestatus unabhängig davon standardmäßig alle 30 Sekunden ab und zeichnet Energie auf. Home und Einstellungen pollen keine Gerätestatusdaten. In statusabhängigen Kategorien werden vorhandene Werte zunächst sofort angezeigt und bei Bedarf aktualisiert. Bei Verbindungsfehlern erscheinen letzte Werte als veraltet und Steuerbuttons werden gesperrt. Die Energieansicht lädt ihren eigenen Bericht unabhängig vom Gerätestatus.

- ipmitool nicht gefunden: IPMITOOL_PATH und Homebrew-Pfad prüfen.
- IPMI-Fehler: Benutzerrechte, Passwort, IPMI-over-LAN und UDP 623 prüfen.
- Proxmox 401/403 oder leere Listen: Benutzer- UND Token-ACLs sowie Ablaufdatum prüfen.
- TLS-Fehler: CA-Pfad und IP-SAN prüfen.
- Handy erreicht Seite nicht: Mac-IP, Bind-Adresse, Firewall und erlaubte Netze/Hosts prüfen.
- Port belegt: andere Instanz beenden oder PORT und Host-Port-Allowlist ändern.
- Sicherheits-Token ungültig: Seite nach Backend-Neustart neu laden.

Optionaler Benutzer-LaunchAgent: scripts/launchagent.example.plist enthält nur eine Vorlage. Absolute Node-/Projektpfade einsetzen, nach ~/Library/LaunchAgents/local.idrac-management.plist kopieren und mit launchctl bootstrap gui/$(id -u) den Dienst laden. Vor dem Umstieg alte Instanz stoppen, bei Pfadwechsel plist aktualisieren und Dienst neu laden. Keine automatische Installation, kein root-Daemon. Start nach Benutzeranmeldung.

## Validierung

`npm test` führt simulierte Tests ohne echte Geräte oder Zugangsdaten aus. `npm run check` prüft JavaScript-Syntax. Details und Prüfgrenzen stehen in VALIDATION.md. .vscode enthält F5-Startkonfigurationen; scripts enthält Startskripte und Dienstvorlage.

Quellen: [Proxmox Benutzer/Token](https://github.com/proxmox/pve-docs/blob/master/pveum.adoc), [Proxmox Zertifikate](https://github.com/proxmox/pve-docs/blob/master/certificate-management.adoc), [API Viewer](https://pve.proxmox.com/pve-docs/api-viewer/index.html), [WebKit Hintergrundfilter](https://webkit.org/blog/3632/introducing-backdrop-filters/).
