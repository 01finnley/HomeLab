# Update auf v0.23 · MacBook → Mac mini

1. Alte Instanz auf dem Mac mini ordentlich beenden. Neue ZIP in einen neuen Ordner entpacken. Bisherige `.env`, `certs/`, **gesamten `data/`-Ordner**, Secret-Dateien und bei Bedarf eigene `show.json`, `services.json` und Logs übernehmen.
2. Bei einem neuen Ordner bestehende Helfer wie bisher dort einrichten: `npm run devices:setup`, `npm run presence:setup`, `npm run presence:usb:setup`, bei Mikrofonnutzung `npm run presence:audio:setup`, bei Ereignisvideos `npm run presence:record:setup`. Native MacBook-Helfer und virtuelle Umgebungen nicht kopieren. Bestehende UIDs und Zugangsdaten behalten.
3. **Auch von v0.22 zwingend `npm run ambilight:setup` auf dem Mac mini neu ausführen.** Der Farbhelfer liefert nun ein kleines Raster für Weißabgleich, Akzentfarbe und Zonen. Alte Helfer melden einen Updatebedarf. USB-/Aufnahme-/Audio-Swift-Helfer sind unverändert; wer im bisherigen Mac-mini-Ordner nur die Programmdateien aktualisiert, kann diese behalten.
4. `npm start`, gegebenenfalls LaunchAgent-Pfad aktualisieren und Browser neu laden. Unter `/ambilight` „Kräftige Bildakzente“ wählen. Bestehende Leinwand-Ecken bleiben erhalten. Gegen Blaustich ein weißes Beamerbild anzeigen und „Weißabgleich aufnehmen“ verwenden; [Anleitung](AMBILIGHT.md).
5. Optional LSC: auf dem Mac mini `npm run lsc:setup`; echte lokale IP, VirtualID und Local Key nach [LSC.md](LSC.md) hinterlegen. `npm run lsc:check` liest nur den Status. Erst nach bestätigtem Profil/Status unter Ambilight „LSC-Panels dazunehmen“ auswählen und speichern. **Eine VirtualID allein genügt nicht.** Die öffentliche App-IP ist kein gültiger lokaler Host. Bestehende .env-Dateien starten weiterhin ohne LSC.

Kameraansichten laden fortlaufend vollständige Einzelbilder und stoppen unsichtbare Abrufe. Der interne gemeinsame Kamerastream, Personenerkennung, Audio-/Videoaufnahmen, 30-Sekunden-Rückblick, Journal-Schalter und feste 48-Stunden-Bereinigung bleiben erhalten. Falls Aufzeichnung läuft, die Ansicht aber deaktiviert ist, `CAMERA_VIEW_ENABLED=true` und vorhandene LAN-/Host-Freigaben prüfen.

Ambilight bleibt bei vorübergehenden Ausfällen eingeschaltet und zeigt den Wiederverbindungsstatus. Statische Filmbilder gelten nicht mehr als eingefrorene Kamera. Manuelle Bedienung eines synchronisierten Ziels und der Aus-Schalter beenden den Modus. Nach einem vollständigen Backend-Neustart bleibt das bisherige Verhalten „aus“, mit erhaltener Kalibrierung. Das Neuladen einer Browserseite ändert den serverseitigen Schalter nicht.

---

# Update auf v0.22 · Beamer-Ambilight & mehr Show-Ansichten

1. Auf dem Mac mini die alte Instanz ordentlich beenden. Neue ZIP dorthin kopieren und vollständig in einen neuen Projektordner entpacken.
2. `.env`, `certs/`, den gesamten `data/`-Ordner sowie bei Bedarf `services.json`, eigene `show.json`, Secret-Dateien und `logs/` übernehmen. `.env` weiter mit Modus 600 schützen. Kalibrierungen liegen künftig in `data/ambilight.json`.
3. In einem neuen Ordner die bisherigen Helfer auf dem Mac mini wie bisher einrichten: `npm run devices:setup`, `npm run presence:setup`, `npm run presence:usb:setup`, bei Mikrofon-Nutzung `npm run presence:audio:setup`, bei Ereignisvideos `npm run presence:record:setup`. UIDs und Zugangsdaten bleiben gültig. Die bisherigen Swift-Helfer sind unverändert; wer die Programmdateien im bestehenden Mac-mini-Ordner aktualisiert, kann sie behalten.
4. Für Ambilight **zusätzlich `npm run ambilight:setup` auf dem Mac mini** ausführen. Vorhandene Webcam-Freigaben reichen; der neue Helfer liest nur die bereits vorhandenen Bilder. Keine MacBook-Umgebungen/Binärdateien kopieren.
5. `npm start`, gegebenenfalls LaunchAgent auf den neuen Ordner umstellen und Browser vollständig neu laden. `/ambilight` öffnen, Leinwand kalibrieren, speichern und den Schalter einschalten. Einzelheiten: [AMBILIGHT.md](AMBILIGHT.md).

Es gibt keine neuen Pflichtpasswörter. Ambilight benötigt die bestehende WiZ-Steuerfreigabe, Kameraansicht und konfigurierte Logitech-Kamera. Die neuen .env-Werte AMBILIGHT_ENABLED und AMBILIGHT_FPS sind optional; der Modus startet unabhängig davon immer aus. Nur WiZ wird synchronisiert. Die Präsenzautomatik überspringt dabei gezielt WiZ, während Tapo und Erkennung weiterlaufen. Manuelle WiZ-Änderungen beenden die Synchronisierung.

**Showmodus:** `/show` bietet zusätzlich Sonnenzeiten/Tageslicht, Live-Systemwerte und Lichtstimmung mit Ambilight-Status. Diese neuen Ansichten lassen sich unter ⚙ einzeln ausblenden; bestehende Inhalte und eigene Texte bleiben erhalten. `/room` bleibt das reine Raumkino. Journal-Schalter, 48-Stunden-Bereinigung, Aufnahmen, Kamera-Rückblick, alle Managementfunktionen und die vier Hauptkategorien sind weiter enthalten.

---

# Update auf v0.21 · Showmodus & Journal-Schalter

1. Alte App **auf dem Mac mini** ordentlich beenden. Neue ZIP vom MacBook zum Mac mini kopieren und in einen neuen Ordner entpacken.
2. Die bisherige `.env`, `certs/`, den **gesamten `data/`-Ordner** und bei Bedarf `services.json`, Secret-Dateien und `logs/` übernehmen. Die Journal-Einstellung wird in `data/presence/index.json` gespeichert und kommt damit mit. Eine eigene `show.json` ebenfalls übernehmen.
3. Bei einem neuen Projektordner die bisherigen Helfer auf dem Mac mini wie gewohnt einrichten: `npm run devices:setup`, `npm run presence:setup`, für Logitech `npm run presence:usb:setup`, für bisherige Pegelunterstützung `npm run presence:audio:setup` und für Ereignisvideos `npm run presence:record:setup`. UIDs und Zugangsdaten in deiner alten .env behalten. Keine MacBook-Umgebungen oder Binärdateien kopieren. Wer nur die Programmdateien im bisherigen Mac-mini-Ordner aktualisiert, kann seine dortigen Helfer behalten; die Swift-Helfer sind gegenüber v0.20 unverändert.
4. `npm start`, gegebenenfalls vorhandenen LaunchAgent auf den neuen Ordner umstellen, Browser vollständig neu laden. Es sind **keine neuen Pflichtvariablen** erforderlich.
5. Auf Home oder in Devices **Showmodus** öffnen. WallPanels Startadresse kann auf die Mac-mini-Adresse mit **`/show`** zeigen. **`/room`** bleibt das bisherige Raumkino.

**Journal:** Devices → Journal → „Protokollierung“. Ausschalten beendet die aktive Video-/Tonaufnahme und unterbindet neue Ereignisse und Startbilder. Bestehende Einträge bleiben abrufbar, die 48-Stunden-Bereinigung läuft weiter. Erkennung, Lichtautomatik und Liveansichten sind unabhängig. Die Einstellung gilt serverweit auf allen Geräten und über Neustarts hinweg. Zum Einschalten müssen PRESENCE_ENABLED und die Journal-Freigabe in .env aktiv sein; ohne explizites PRESENCE_LOG_ENABLED folgt diese wie bisher PRESENCE_ENABLED.

**Show:** Raumkino, Wetter für Viersen, Live-Raumüberblick, Stadtgeschichten und optionale eigene Texte. Uhr und Anwesenheit bleiben sichtbar. Über ⚙ Inhalte und Tempo auswählen. Wetter benötigt ausgehendes HTTPS zu Open-Meteo und kann mit SHOW_WEATHER_ENABLED=false vollständig deaktiviert werden. Stadttexte sind kuratierte Informationen mit Quellen, keine aktuellen Nachrichten. Details und eigene Texte: [SHOW.md](SHOW.md).

Alle früheren Funktionen einschließlich Dateien, Editor, Energie, iDRAC, Proxmox, Lichtsteuerung, Kamera-Livebilder, 30-Sekunden-Rückblick und Ereignisvideos bleiben enthalten. Bestehende Zugangsdaten werden nicht mitgeliefert.

---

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

# Update auf v0.17 · Fotos, echte Maße, optionales Mikrofon

1. Alte Instanz auf dem **Mac mini** beenden und neue ZIP dort in einen neuen Ordner entpacken. `.env`, `certs/`, `data/`, gegebenenfalls `services.json` übernehmen. Den bisherigen Ordner als Rückfall behalten. Keine `.presence/`, `.venv-tapo/` oder andere MacBook-Laufzeitumgebungen mitkopieren.
2. Im neuen Ordner `npm run devices:setup` und **`npm run presence:setup`** ausführen. Der zweite Befehl baut die erweiterte Bildauswertung passend für den Mac mini.
3. Falls du die optionalen Nebel-Koordinaten aus v0.16 explizit gesetzt hast, ersetzen: `PRESENCE_CAMERA_X=126`, `PRESENCE_CAMERA_Z=147`, `PRESENCE_CAMERA_YAW_DEGREES=-13`. Ohne diese Zeilen gelten die neuen Vorgaben automatisch. Alte Koordinaten werden zum Schutz auf den neuen Raum begrenzt, sind aber nicht korrekt kalibriert. Die bestätigte Blickrichtung ist vom Tablet-Regal zum Bett/Fenster.
4. `npm run presence:check` prüft lesend Kamera und Erkennung; danach `npm start`. Browser vollständig neu laden. Vorhandenen LaunchAgent auf den neuen Projektpfad umstellen. WallPanel kann dieselbe Mac-mini-URL mit `/room` behalten.
5. Optional das Mikrofon **auf dem Mac mini** nach [AUDIO.md](AUDIO.md) einrichten und freigeben. Standardmäßig aus, keine neue Pflichtinstallation. Deine bisherigen Zugangsdaten und Lichtfreigaben bleiben gültig.

Das Raum-Modell benötigt keine Konfiguration. Kamera, Lichtaktionen und Mikrofon behalten getrennte Freigaben. Alle anderen Funktionen sind weiter enthalten.

**Zweite Kamera:** Logitech per USB am Mac mini wird zusätzlich unterstützt. Auf dem Mac mini `npm run presence:usb:setup`, `npm run presence:usb:list`, `npm run presence:usb:authorize`; die genaue UID lokal setzen und `npm run presence:usb:check` ausführen. Danach optional `PRESENCE_USB_ENABLED=true`. Eine positive Sichtung reicht, Abwesenheit braucht beide gültigen Bilder. Blickrichtung quer in die Raummitte ist grob voreingestellt. **[Vollständige Einrichtung](CAMERA_USB.md)**.

---

# Update auf v0.16 · Raumkino

Alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` wie bisher in den neuen Ordner auf dem Mac mini übernehmen. Tapo mit `npm run devices:setup` einrichten und den nativen Kamerahelfer mit `npm run presence:setup` neu bauen. Danach `npm start`. Die auf dem MacBook erzeugten Umgebungen/Binärdateien nicht kopieren.

Neue Anzeige: **`/room`**, auch über „Raumkino“ in Devices erreichbar. Als WallPanel-Startadresse die Mac-mini-Adresse mit `/room` verwenden. [ROOM_DISPLAY.md](ROOM_DISPLAY.md) erklärt Vollbild, Daueranzeige und den optionalen Personen-Nebel.

`PRESENCE_INTERVAL_MS` ist neu und hat ohne Eintrag den Standardwert 1000. Alle bisherigen Kamera- und Lichtfreigaben bleiben bestehen; kein automatisches Aktivieren zuvor deaktivierter Kameras oder Lichtaktionen. Die optionalen Kalibrierwerte müssen nur bei abweichender Kameraposition angepasst werden. Der bisherige Raum sowie sämtliche Hauptkategorien bleiben verfügbar.

---

# Update auf v0.15 · MacBook → Mac mini

1. Neue ZIP vom MacBook auf den Mac mini kopieren und in einen neuen Ordner entpacken. Den bisherigen Ordner als Rückfall behalten.
2. Die alte `.env` vollständig übernehmen, ebenso `certs/`, `data/` und bei Bedarf `services.json`. `.env`: `chmod 600 .env`. Die Beispieldatei ersetzt keine Zugangsdaten.
3. Im **neuen Projektordner auf dem Mac mini** `npm run devices:setup` ausführen. Die Python-Umgebung vom MacBook nicht kopieren.
4. Zunächst `npm start` und die bisherigen Geräte-/Serverfunktionen prüfen. Port 3100 kann nur von einer Instanz belegt werden; die alte Instanz vorher ordentlich beenden.
5. Für Kamera: dort einmal `npm run presence:setup`, neue Kamera-Zeilen nach [CAMERA.md](CAMERA.md) ergänzen, `npm run presence:check`. Zuerst mit `PRESENCE_ACTIONS_ENABLED=false` beobachten, dann die Lichtautomatik freigeben und App neu starten.
6. Bei Autostart den bestehenden LaunchAgent auf Node- und Projektpfad **des Mac mini** aktualisieren. Eine noch auf den alten Ordner zeigende Instanz nutzt weiterhin die alte Version. Einzelheiten und Beispiel in README / `scripts/launchagent.example.plist`.

Ohne neue Präsenz-Einstellungen bleibt die Kamera ausgeschaltet. Die Raumkorrekturen benötigen keine Konfiguration. Alle bisherigen `.env`-Namen bleiben gültig, einschließlich Energie-, Datei-/Editor-, WiZ-/Tapo- und Proxmox-Einstellungen. Ein neuer Browser-Tab oder vollständiges Neuladen sorgt dafür, dass die neuen JavaScript-Dateien geladen werden.

Für Zugriff vom Fire-Tablet weiter die Mac-mini-Adresse verwenden, nicht die MacBook-Adresse: `BIND_HOST=0.0.0.0`, exakte Mac-mini-IP mit Port in `ALLOWED_HOSTS`, Managementnetz in `ALLOWED_CIDRS`. Nur LAN/VPN; keine Router-Portfreigabe. Für iCloud-/Dateipfade gelten die auf dem Mac mini vorhandenen Dateien und Berechtigungen.

---

# Update auf v0.14 · Raumansicht


**Von v0.13.1:** Keine neue .env-Variable. Alle neuen Frontend- und Grafikmodule vollständig übernehmen. Nach Neustart den Browser vollständig neu laden. Im neuen Ordner Tapo wie bisher einmal mit `npm run devices:setup` einrichten. **ROOM.md** beschreibt die neue Ansicht, **CAMERA.md** den optionalen WallPanel-Stream.

**Von v0.13:** Deine .env kann unverändert übernommen werden. Für Tapo zwingend einmal `npm run devices:setup` im aktualisierten Projekt ausführen, auch wenn die alte Python-Umgebung bereits existiert. Danach Node-Server neu starten und Browser vollständig neu laden. Der neue Helfer unterstützt TPAP; ein Umschalten der Gerätesicherheit ist dafür nicht nötig.

Neu: fünfte Kategorie **Devices im Observatorium**, kein zusätzlicher Tab in der vierteiligen Hauptnavigation. Die bestehenden IPs sind vorbelegt; WiZ ist standardmäßig lesend verfügbar. Für Lichtsteuerung `DEVICES_ACTIONS_ENABLED=true` setzen. Tapo benötigt optional Python >=3.11, `npm run devices:setup` und `TAPO_USERNAME`/`TAPO_PASSWORD` in deiner geschützten .env. Hue bleibt gemäß deiner Bluetooth-Angabe ein sichtbares Objekt ohne Live-Status. Vollständige Anleitung: **DEVICES.md**.

1. Alten Node-Server sauber beenden und das neue ZIP vollständig in einen neuen Ordner entpacken.
2. Vorhandene `.env`, Proxmox-CA, Secret-Dateien und optional `services.json` übernehmen. Pfade prüfen; .env und Secret-Dateien weiterhin mit Modus 600 schützen.
3. Den **gesamten data/-Ordner** übernehmen, damit Energiejournal, Tarife und optionale Observer-Feeds erhalten bleiben. Bei ENERGY_DATA_DIR den bisherigen Speicher weiterverwenden. Nur eine Serverinstanz darf diesen Energieordner beschreiben. logs/ bei Bedarf für das Aktionsprotokoll übernehmen.
4. Im neuen Projektordner `npm start`; einen vorhandenen LaunchAgent auf diesen Pfad umstellen und den alten Dienst beenden. Kein npm install und kein Build nötig.
5. Optional EDITOR_ROOT und EDITOR_WRITE_ENABLED ergänzen (siehe EDITOR.md); alle bisherigen Werte bleiben gültig. Editor-Dateien bleiben im externen Projektordner, Sicherungen in data/editor-backups.
6. Browser vollständig neu laden, `/live` öffnen. ✦ / G startet den automatischen Nahflug: Anflug, Dateiinformationen und Weiterflug durch die Sternwolke. ⌕ öffnet die gesamte Dateisuche direkt in diesem Modus. Die normale Management-App bleibt unter `/`.

**Neu in v0.12.2:** Die normalen Sternbeschriftungen sind wieder kompakt und dezent, bei Full HD ungefähr 13 px bzw. 14 px ausgewählt. Dünnere Schrift, kleinere Polster und ein ruhiger Hintergrund schaffen mehr Platz für die Galaxie. Die gemessene Platzierung und sämtliche Funktionen bleiben erhalten. Browser nach dem Update vollständig neu laden.

**Seit v0.12:** Größere Dateinotizen, durchgehender Weiterflug ohne Abbremsen auf halber Strecke, gemeinsame Tour-/Kamerazeit und angepasste Nahansicht. Keine neuen Pflichtvariablen. Nach dem Neustart die Browserseite vollständig neu laden, damit alle neuen Module und Styles geladen werden.

**Seit v0.11:** Home → Datei-Workspace oder /editor. Im normalen Datei-Atlas einen Ordner wählen: vollständiger verbundener Ast mit weicher Auffächerung. Dateisterne/Ordner → separater Editor für ausdrücklich freigegebene lokale Inhalte.

Alle früheren Funktionen, die vier Hauptkategorien, die korrigierte untere Leiste, Liquid Glass, Aktionsbestätigungen, LAN-/VPN-Grenzen und die Energie-Korrektur gegen Weiterzählen bei ausgeschaltetem Server bleiben enthalten. Bestehende .env und Proxmox-CA sind kompatibel. Keine neuen Pflichtvariablen.

## Dateien ohne Seitenwechsel

Der Browser lädt den vollständigen erfassten Katalog. Jede Datei liegt als eigener Grafikpunkt im selben Kosmos, auch bei niedriger Grafikqualität. Die durchgehend scrollbare Liste ersetzt die früheren Weiter-/Zurück-Seiten. Suche oder Klick fokussieren jede einzelne Datei, ohne dafür andere Dateien aus der Galaxie zu entfernen. Ordnerfilter und Breadcrumbs bleiben verfügbar.

Die neue Darstellung braucht alle neuen Grafik-, Katalog- und Kameramodule aus dem Paket. Keine Dateien nur teilweise austauschen. Der Momentaufnahme-Export enthält weiterhin eine begrenzte Dateivorschau und vollständige Summen; die Galaxie benutzt den neuen vollständigen Katalog.

Eine vorhandene OBSERVER_FILES_ROOT wird rekursiv eingelesen. Ein ausdrücklich konfiguriertes Home-Verzeichnis funktioniert jetzt ohne die frühere Codeänderung. Versteckte/geheime Dateien, Library/System, Symlinks und nicht lesbare Einträge bleiben ausgelassen. Die Dateisystemwurzel bleibt gesperrt. Anleitung für `/Users/finnhadem`: **OBSERVER.md**.

Der neue Standard beträgt 250.000 Einträge; bestehende explizite .env-Werte bleiben wirksam. Bei größeren Beständen OBSERVER_FILES_LIMIT bewusst auf bis zu 1000000 erhöhen. Eine erreichte Grenze wird angezeigt. Einträge umfassen Dateien und Ordner zusammen. Große Inventare brauchen mehr Startzeit und Speicher; die Obergrenze verspricht keine gleichbleibende Bildrate auf jedem Gerät.

Bei OBSERVER_FILES_MANIFEST den neuen Sammler samt server/observer-files.mjs übernehmen, mit passender --limit-Grenze neu ausführen und das JSON synchronisieren. Ein altes Inventar bleibt kompatibel, enthält aber nur die damals erfassten Dateien. Fehlende Erstellungszeiten bleiben als nicht gemeldet gekennzeichnet. Das Datei-Importlimit beträgt 256 MiB. Für Home-Wurzeln im eigenständigen Sammler zusätzlich --allow-home verwenden.

## Vorhandene Integrationen

PVE-RRD benötigt weiterhin lesende Sys.Audit- und VM.Audit-Rechte auf den gewünschten Nodes/Gästen. Datei-Atlas und Zeek-Protokollquelle bleiben bewusst konfiguriert; es werden keine VM-Dateisysteme automatisch geöffnet und keine Pakete erfasst. Im Demo-Modus sind alle Quellen simuliert und die private .env wird nicht gelesen.

Historische Fehlzählungen aus Versionen vor v0.6.2 werden nicht rückwirkend verändert. Die Netzwerk-Historie bleibt ein rollendes Proxmox-RRD-Stundenfenster und kein Abrechnungszähler.
