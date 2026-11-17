**Seit v0.20:** [Ereignisvideos mit optionalem Logitech-Mikrofon und 48-Stunden-Bereinigung](RECORDING.md). Der Live-Rückblick im RAM und die Pegelauswertung bleiben getrennt.

# Kameraansicht · Live und 30 Sekunden Rückblick

Unter **Kosmos → Devices** gibt es jetzt **Lichter / Kameras**. Tablet und Logitech erscheinen als eigene Kamera-Geräte. Anklicken öffnet das große Kamerafenster. Die Kameras sind außerdem im gemessenen Zimmer am Tablet-Regal platziert; die Logitech besitzt ein kleines Gehäuse mit Standfuß, Objektiv und einem eigenen Anker. Schwebende, leicht transparente Vorschauen sind über dünne Linien mit den Positionen verbunden.

## Update auf dem Mac mini

Die neue ZIP auf dem **Mac mini** entpacken. Alte `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen. Den alten Ordner als Rückfall behalten und die alte Instanz vor dem Start beenden. Im neuen Projektordner:

```sh
npm run devices:setup
npm run presence:setup
npm run presence:usb:setup
npm run presence:audio:setup
npm start
```

Die Audio-Einrichtung nur ausführen, wenn du die optionale Mikrofon-Unterstützung verwendest. Die native USB-Einrichtung ist nötig, um den neuen Bildtakt zu verwenden. Kein Kopieren der `.presence/` oder `.venv-tapo/` vom MacBook. Zugangsdaten, USB-Geräte-UID und Mikrofon-UID aus deiner bisherigen `.env` bleiben gültig. Falls macOS nach dem Neubauen die Kamerafreigabe erneut verlangt, auf dem Mac mini `npm run presence:usb:authorize` ausführen; analog `presence:audio:authorize` nur für das Mikrofon. Der Browser selbst benötigt weder Kamera- noch Mikrofonfreigabe.

Bei bereits aktivierter Kameraerkennung (`PRESENCE_ENABLED=true`) ist die Kameraansicht ohne neue Pflichtvariable eingeschaltet. Die Logitech benötigt weiterhin `PRESENCE_USB_ENABLED=true` und die zuvor eingerichtete `PRESENCE_USB_DEVICE_UID`. Unter Devices sind beide Einträge auch bei fehlender Einrichtung sichtbar und zeigen ihren tatsächlichen Verbindungszustand.

Optionale Einstellungen:

```dotenv
CAMERA_VIEW_ENABLED=true
CAMERA_FPS=5
CAMERA_BUFFER_MIB=64
```

`CAMERA_VIEW_ENABLED` schaltet Liveansicht und Bildpuffer getrennt von der Personenerkennung. Ohne Wert folgt es `PRESENCE_ENABLED`; explizit `false` deaktiviert Vorschau und Rückblick, während die bisherige Erkennung weiterarbeiten kann. `CAMERA_FPS` erlaubt 1–8 Bilder pro Sekunde. Das ist eine ressourcensparende MJPEG-Beobachtungsansicht, keine 25/30-fps-Videokonferenz. Die tatsächlich empfangene Bildrate steht im Fenster. Bei älterem USB-Helfer ist sie niedriger; neu bauen.

`CAMERA_BUFFER_MIB` begrenzt den Bildpuffer auf 64–128 MiB **pro Kamera**, standardmäßig zusammen höchstens 128 MiB JPEG-Nutzdaten. Bei großen Bildern wird die Puffer-Bildrate angepasst. Zusätzlich benötigen Node, Decoder, letzte Bilder und begrenzt viele Netzwerkverbindungen etwas Arbeitsspeicher. Sehr langsame/unterbrochene Kameras oder extreme Bildgrößen können die verfügbare Historie reduzieren; die Anzeige zeigt den tatsächlich vorhandenen Umfang.

## Bedienung

- **Kameras** zeigt Tablet und Logitech mit Verbindung und verfügbarem Rückblick. Ein Klick auf einen Eintrag oder eine schwebende Vorschau öffnet das Fenster.
- **Live** zeigt das aktuelle Bild. **−30 s** startet fortlaufende Wiedergabe ungefähr 30 Sekunden hinter dem Livezeitpunkt. Beide laufen weiter; der Zeitversatz bleibt bestehen.
- Mit dem **Zeitregler** wählst du einen anderen Abstand zwischen 0 und 30 Sekunden. Noch nicht aufgebaute Historie wird nicht erfunden; die Auswahl wird auf den vorhandenen Bereich begrenzt.
- **Pause** zeigt ein Standbild. Der Hintergrundpuffer läuft weiter. Ein pausiertes Einzelbild kann im Browser bis zum Schließen sichtbar bleiben. Liegt es beim Fortsetzen außerhalb des Puffers, wechselt die Ansicht mit Hinweis zu Live.
- **Tablet / Logitech** wechselt die Quelle. Die jeweils neue Kamera startet bei Live.
- **Vollbild** vergrößert das Fenster, soweit Browser/WallPanel dies unterstützen. Auf Fire OS kann alternativ der vorhandene Kioskmodus genutzt werden.
- **Kameras ▣** in der Raumleiste blendet die schwebenden Vorschauen aus/ein. Auf großen Ansichten sind sie standardmäßig sichtbar. Auf Handys beginnen sie ausgeblendet; bei Aktivierung erscheint platzsparend eine Vorschau. Die vollständigen Kamerafenster bleiben jederzeit über die Geräteauswahl erreichbar. Außerhalb des sichtbaren Bereichs kann eine Vorschau ausgeblendet werden; der Kameraeintrag bleibt verfügbar.
- **Raumfokus** vergrößert weiterhin das Zimmer, inklusive Kamera-Vorschauen. Die bisherige reine Raumkino-Ansicht `/room` behält Uhr, Raum und Anwesenheit bei.

## Was gespeichert wird

Der Mac mini hält einen **rollenden Bildpuffer von ungefähr 30 Sekunden ausschließlich im RAM**. Nach dem Start füllt er sich erst; „−30 s“ wird nach etwa einer halben Minute verfügbar. Alte Bilder werden laufend verworfen. Kein Videofile, keine Kamera-Tonspur und kein Cloud-Upload. Seit v0.19 speichert das **separate Anwesenheitsjournal** je eine Momentaufnahme beider Kameras bei bestätigter Anwesenheit auf dem Datenträger; siehe [PRESENCE_LOG.md](PRESENCE_LOG.md). Ein Neustart leert den Puffer. Browser-/Netzwerk-Caches sind für Bilder und Streams deaktiviert. Die optional vorhandene Mikrofon-Auswertung bleibt davon getrennt und liefert weiterhin nur Pegel für die Anwesenheit.

Tablet und Logitech werden jeweils **einmal** erfasst. Personenerkennung und sämtliche Vorschauen nutzen dieselben aktuellen Bilder. Auch mehrere Browser öffnen keine zusätzlichen Kameraquellen. Verborgene Tabs und geschlossene Kamerafenster stoppen ihre Bildübertragung; der 30-Sekunden-Puffer auf dem Mac mini läuft weiter. Maximal vier Bildstreams pro Client-IP und zwölf insgesamt; langsame Empfänger können Bilder überspringen. Es gibt keine serverseitige Bild-/Ton-Exportfunktion.

## Aus der Ferne

Die Ansicht ist über dieselbe **Mac-mini-Adresse im erlaubten LAN/VPN** erreichbar wie die übrige App, beispielsweise `http://10.0.10.7:3100/live?chapter=devices&tour=0&presentation=observatory`. Nicht die Entwicklungsadresse des MacBooks verwenden. Die bestehenden Host-, Netzwerk- und Ursprungssperren gelten auch für Kamera-Bilder. Keine zusätzlichen Kamera-Ports oder Router-Portfreigaben nötig. Alle Clients mit erlaubtem Zugriff auf diese App können auch die aktivierten Kamerabilder sehen; ein zusätzlicher UI-Login wurde entsprechend deiner bisherigen Vorgabe nicht ergänzt.

## Fehler und Prüfung

„Nicht aktiviert“: Einstellungen oben prüfen und Backend neu starten. „macOS-Freigabe fehlt“: USB-Freigabe auf dem Mac mini prüfen. „Kein aktuelles Bild“: Kamera, WLAN/USB und Backend prüfen; alte Bilder werden nicht als aktuelles Livebild ausgegeben. Bei einem Ausfall wird die Ansicht als nicht aktuell markiert; der Puffer läuft ab und wird nicht mit alten Bildern aufgefüllt. Die Lichtautomatik behält ihre bisherigen Kamera-Ausfallregeln bei.

Die Demo verwendet ausschließlich deutlich beschriftete synthetische Zimmerillustrationen, keine echten Kameras oder Aufnahmen. Auf dem MacBook wurde der neue Tablet-MJPEG-Empfang kurz mit acht echten Bildern geprüft, ohne Bilder zu speichern oder Lichtbefehle zu senden. Die Logitech-Ausgabe wurde kompiliert und ohne Webcam-Capture selbstgetestet. Die neue USB-Bildrate und die tatsächliche WallPanel-/Fire-Darstellung müssen nach dem Umzug auf den Mac mini dort geprüft werden.
