# Ereignisaufnahmen · v0.20

Unter **Devices → Anwesenheitsjournal** wird jede bestätigte Anwesenheitsphase als Video erfasst. Tablet und Logitech stehen **nebeneinander in derselben MP4-Datei**, einschließlich Quellenname und Aufnahmezeit. Im Player kannst du beide Perspektiven sehen oder Tablet/Logitech einzeln vergrößern. Abspielen, Pause, Zeitregler, Ton und Vollbild sind enthalten. Längere Ereignisse bestehen aus fortlaufenden Abschnitten von etwa einer Minute; der Player spielt automatisch weiter. Der gerade offene Abschnitt wird nach Abschluss abspielbar. Die Startbilder bleiben zusätzlich vorhanden.

Auf dem Handy beginnt das Journal mit einer übersichtlichen Ereignisliste. Ein Ereignis öffnet die eigene Detailansicht; **← Ereignisse** führt zurück. Große Schaltflächen, ein breites Datumsfeld und die vergrößerbare Perspektive ersetzen die bisherige lange Mischansicht. Präsenz- und Journal-Schaltflächen stehen in der Devices-Übersicht nebeneinander. Die Raumwerkzeuge lassen sich bei schmalen Displays waagerecht verschieben. Hauptansicht: Power-Aktionen sind auf dem Handy in zwei Spalten angeordnet.

## Auf dem Mac mini einrichten

Die neue ZIP wie bisher auf den **Mac mini** kopieren und dort in einen neuen Ordner entpacken. Alte Instanz sauber beenden. `.env`, `certs/`, `data/` und gegebenenfalls `services.json` übernehmen; keine `.presence/` oder `.venv-tapo/` vom MacBook kopieren. Im neuen Projektordner:

```sh
npm run devices:setup
npm run presence:setup
npm run presence:usb:setup
npm run presence:record:setup
# Nur wenn bisher die Pegel-Unterstützung verwendet wird:
npm run presence:audio:setup
npm start
```

Der neue Befehl **presence:record:setup ist für echte Videos erforderlich**. Er baut einen kleinen nativen macOS-Helfer. Deine bisherigen Kamera-IPs, USB-UIDs, Lichtfreigaben und Zugangsdaten bleiben gültig. Kein FFmpeg, Cloud-Konto oder neuer Browser-Login nötig. Benötigt wie die bestehenden Kamerahelfer die Apple Command Line Tools. Der Aufnahmehelfer öffnet keine zusätzliche Webcam: Er verarbeitet die bereits vorhandenen Kamerabilder aus dem Node-Backend. Ein fehlender Helfer wird im Ereignis angezeigt; dann stehen weiterhin Startbilder und bisherige App-Funktionen zur Verfügung.

Standardmäßig aktiv, wenn das Anwesenheitsjournal aktiv ist:

```dotenv
PRESENCE_RECORD_ENABLED=true
PRESENCE_RECORD_FPS=5
PRESENCE_RECORD_MAX_GIB=10
PRESENCE_RECORD_AUDIO_ENABLED=false
PRESENCE_RECORD_AUDIO_DEVICE_UID=
```

`PRESENCE_RECORD_ENABLED=false` schaltet Videos unabhängig vom Journal ab. `PRESENCE_RECORD_FPS` erlaubt 1–8 Bilder/s, Standard 5. Dies ist eine fortlaufende Beobachtungsaufnahme mit ressourcenschonender Bildrate; Bewegung zwischen zwei Kamerabildern kann damit nicht aufgezeichnet werden. Die tatsächlich verfügbaren Kameraquellen begrenzen die Bildrate zusätzlich. Die bisherige `CAMERA_FPS` betrifft Live-/Kameraerfassung. `CAMERA_VIEW_ENABLED=false` blendet Liveansicht/Rückblick aus; die zur Aufnahme und Erkennung benötigte Kameraerfassung läuft weiter.

## Optionaler Ton vom Logitech-Mikrofon

Der bisherige Pegelhelfer für dein Klinkenmikrofon bleibt unabhängig. Er zeichnet weiterhin keinen Ton auf. **Video-Ton benötigt eine eigene Freigabe für Observer Recorder und die Audio-UID des Logitech-Mikrofons.** Die Video-UID `PRESENCE_USB_DEVICE_UID` ist dafür nicht geeignet.

Nur auf dem Mac mini:

```sh
npm run presence:record:list
npm run presence:record:authorize
npm run presence:record:check
```

Die Liste nennt Audioeingänge mit Name und UID. Den eindeutig zur Logitech gehörenden Eingang wählen; seine UID lokal in `.env` eintragen:

```dotenv
PRESENCE_RECORD_AUDIO_ENABLED=true
PRESENCE_RECORD_AUDIO_DEVICE_UID="GENAUE_AUDIO_UID_AUS_DER_LISTE"
```

Danach Backend neu starten. Der Check prüft den Helfer ohne Mikrofonaufnahme. Der Aufnahmeprozess verwendet ausschließlich diese UID und wechselt bei einem fehlenden Gerät nicht auf einen anderen Eingang. Im nächsten Ereignis zeigt der Status, ob Video mit Ton möglich ist. Fehlende Freigabe oder ein fehlendes Mikrofon lassen die Videoaufnahme weiterlaufen, mit entsprechendem Hinweis. Unter macOS → Datenschutz & Sicherheit → Mikrofon muss **Observer Recorder** freigegeben sein. Ein anderer Mac, ein neues App-Bundle oder neue Signierung kann eine erneute Freigabe benötigen.

Der Ton liegt als AAC-Spur **im Video**. Die Wiedergabe startet stumm; **Ton an** schaltet nur den Player hörbar. Das aktiviert keine Mikrofonaufnahme. Es wird ausschließlich während einer aufgezeichneten Anwesenheitsphase aufgenommen, nicht rund um die Uhr. Ein positiver Test mit dem tatsächlichen Logitech-Mikrofon muss auf dem Mac mini erfolgen.

## Beginn, Ende und Ausfälle

Zwei positive Kameraprüfungen bestätigen den Beginn. Ein kurzer RAM-Vorlauf der vorhandenen Kamerabilder reicht ungefähr bis zur ersten dieser Sichtungen zurück. Mikrofontöne allein starten kein Ereignis. Aufgezeichnet wird auch während kurzer unsicherer Sichtungen und des Abwesenheits-Countdowns. **Das Video enthält deshalb bis zu zehn Sekunden Nachlauf** (bzw. deinen konfigurierten Abwesenheitswert). Die geschätzte Aufenthaltsdauer bleibt bis zum Beginn der bestätigten Abwesenheit berechnet. Dies sind zwei bewusst verschiedene Zeitangaben.

Die Lichtautomatik-Pause stoppt die Aufzeichnung nicht. Ein Kameraausfall wird im Video durch eine fehlende Perspektive gekennzeichnet, statt ein altes Bild unbegrenzt als aktuell auszugeben. Nach längerer visueller Erkennungslücke wird das Ereignis wie bisher als unterbrochen beendet. Bei einem harten Absturz kann der zuletzt offene, noch nicht abgeschlossene Minutenclip verloren gehen. Abgeschlossene Clips bleiben erhalten. Ein sauberes Beenden wartet auf den letzten Clip. Überlastung/Encoder-/Speicherfehler werden als unvollständige Aufnahme angezeigt; eine lückenlose Sicherheitskamera-Aufzeichnung wird damit nicht zugesichert.

## 48 Stunden und Speicher

Feste Aufbewahrung: **48 Stunden**. Frühere Werte von `PRESENCE_LOG_RETENTION_DAYS`, etwa 30, verlängern die Aufbewahrung nicht mehr. Auch vorhandene alte Fotoeinträge werden nach dieser Regel bereinigt. Abgeschlossene Ereignisse älter als 48 Stunden verschwinden vollständig. Bei einem längeren laufenden Ereignis werden einzelne alte Bilder und Clips ebenfalls entfernt; Videoclips werden nach dem Zeitpunkt ihres Beginns bewertet, sodass sie keine älteren Frames festhalten.

Bereinigung läuft direkt beim Start, bei neuen Clips und ungefähr alle zehn Sekunden, solange das Backend läuft. Ist der Mac ausgeschaltet, erfolgt die nächste Bereinigung beim Start. Gelöschte Dateien in eigenen Backups, Papierkorb-Kopien oder bereits gespeicherte Browser-Downloads kann die App nicht entfernen. Die Regel betrifft ausschließlich das von dieser App verwaltete Anwesenheitsarchiv.

Zusätzlich gilt das Bild-/Videobudget, Standard **10 GiB** (`PRESENCE_RECORD_MAX_GIB`, 1–256). Bei Erreichen werden die ältesten Aufzeichnungen früher entfernt. `PRESENCE_LOG_MAX_ENTRIES` begrenzt weiterhin die Ereignisanzahl, Standard 500. Der frühere Foto-Parameter `PRESENCE_LOG_MAX_MIB` steuert nicht mehr das neue Video-Budget. Die Anzeige zeigt Grenzen und Nutzung. Index und der gerade offene Minutenclip brauchen zusätzlich etwas Platz. Die tatsächliche Datenmenge hängt von Bildinhalt, Bildrate und Aufenthaltsdauer ab.

Speicherort innerhalb des Projektordners:

```text
data/presence/index.json
data/presence/<Ereignis-UUID>-tablet.jpg
data/presence/<Ereignis-UUID>-usb.jpg
data/presence/recordings/<Ereignis-UUID>/000000.mp4
```

Ordner mit Modus 700, Dateien mit Modus 600; vorhandene Dateirechte und genug freier Speicher sind nötig. Keine pauschalen 777-Freigaben. Im Demomodus steht alles getrennt unter `data/demo-presence/`: ausschließlich synthetische Illustrationen und ein generierter Testton. Keine MacBook-Kamera oder Mikrofonaufnahme.

## Einzelnes Ereignis löschen

Ereignis öffnen → **Ereignis löschen** → bestätigen. Bilder, Videos, Tonspur und Metadaten werden entfernt. Ein laufendes Ereignis wird beendet; während derselben Anwesenheitsphase entsteht nicht sofort ein Ersatzereignis. Nach bestätigter Abwesenheit und erneuter Anwesenheit beginnt ein neuer Eintrag. Ein Neustart startet eine neue Erkennungsphase. Wird das Entfernen durch Dateirechte blockiert, zeigt die App dies an und versucht die vorgemerkte Bereinigung später erneut.

Die vorhandenen LAN-/VPN-, Host-, Origin- und CSRF-Sperren gelten auch für Videos und Löschen. Kein öffentlicher `/data`-Ordner, kein neuer Kamera-Port. Videos können über Range-Anfragen gespult werden. **Alle Clients, die deine App im erlaubten LAN/VPN erreichen dürfen, können auch Aufnahmen sehen und nach Bestätigung löschen.** Keine namentliche Identifikation oder individuelle Personenzuordnung.

## Abschlussprüfung dort

1. Mit Person im Sichtfeld ein Ereignis erzeugen, beide Perspektiven prüfen und eine Minute warten. Der erste Videoclip erscheint im Journal.
2. Verlassen und nach dem Countdown das Ende prüfen. Video von Anfang bis Ende abspielen; Tablet/Logitech vergrößern und spulen.
3. Optional eine kurze Tonprobe mit der ausgewählten Logitech machen und im Player bewusst hörbar schalten.
4. Ein Testereignis löschen; alle zugehörigen Dateien müssen verschwinden. Backend sauber neu starten und einen anderen Eintrag erneut öffnen.

Technische Grundlage: Apples [AVAssetWriter-Pixelbuffer-Zeitpunkte](https://developer.apple.com/documentation/avfoundation/avassetwriterinputpixelbufferadaptor/append(_:withpresentationtime:)) und [CoreMedia-Zeitstempelkopie](https://developer.apple.com/documentation/coremedia/cmsamplebuffercreatecopywithnewtiming(allocator:samplebuffer:sampletimingentrycount:sampletimingarray:samplebufferout:)).
