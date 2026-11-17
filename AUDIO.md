**Seit v0.20:** [Ereignisvideos mit optionalem Logitech-Mikrofon und 48-Stunden-Bereinigung](RECORDING.md). Der Live-Rückblick im RAM und die Pegelauswertung bleiben getrennt.

# Optionales Mikrofon · nur auf dem Mac mini einrichten

v0.17 kann die lokale Kameraerkennung mit **Geräuschpegeln** unterstützen. Es entstehen keine Tondateien, keine Gesprächsaufzeichnungen und keine Transkripte. Audio-Puffer werden ausschließlich im nativen Helfer im RAM verarbeitet und sofort verworfen; Node erhält etwa einmal pro Sekunde mittlere/Spitzenpegel in dBFS. Keine Cloud und kein Audio im Browser.

Ein Geräusch beweist keine Anwesenheit. Deshalb schaltet Ton allein **kein Licht ein**. Nach einer bestätigten Kamerasichtung können mehrere auffällige Pegeländerungen eine kurze Erkennungslücke überbrücken. Dann steht im Raumkino „Anwesenheit vermutet“; es wird keine Personenposition erfunden. Nach spätestens 45 Sekunden ohne neue sichere Sichtung endet diese Unterstützung, auch bei anhaltenden Geräuschen. Ein Kamerafehler bleibt „Anwesenheit unklar“ und löst kein Ausschalten aus.

## 1. Prüfen, ob das Mikrofon wirklich als Eingang erkannt wird

Auf dem **Mac mini**, nicht auf dem Entwicklungs-MacBook: Systemeinstellungen → Ton → Eingabe. Dort muss dein angeschlossenes Mikrofon als Eingabegerät erscheinen und beim Sprechen einen Pegel zeigen. Der M1-Mac-mini führt in Apples technischen Daten einen 3,5-mm-Kopfhöreranschluss auf; daraus folgt nicht, dass dein Klinkenmikrofon dort als Eingang funktioniert. Falls es nicht in „Eingabe“ erscheint, brauchst du gegebenenfalls einen passenden USB-Audioadapter bzw. ein USB-Mikrofon. Ein reiner Kopfhöreradapter hilft nicht automatisch.

## 2. Helfer bauen und bewusst freigeben

Neue ZIP auf dem Mac mini entpacken, bestehende `.env`/`certs/`/`data/` übernehmen. Im neuen Projektordner:

```sh
npm run presence:audio:setup
npm run presence:audio:list
npm run presence:audio:authorize
npm run presence:audio:check
```

`setup` kompiliert den mitgelieferten Swift-Code zu `.presence/ObserverAudio.app`. Es öffnet noch kein Mikrofon. `list` zeigt die erkannten Eingänge mit deren UID. `authorize` fragt gezielt die macOS-Mikrofonfreigabe an. `check` öffnet den gewählten Eingang für acht Sekunden und zeigt ausschließlich Pegelzeilen. Bei fehlender Freigabe unter Systemeinstellungen → Datenschutz & Sicherheit → Mikrofon prüfen, ob **Observer Audio** oder der startende Terminal-/Node-Prozess freigegeben werden muss. Die genaue Zuordnung hängt vom Startkontext unter macOS ab. Nach einem Update/Rebuild kann eine erneute Freigabe nötig sein. Kein globales Zurücksetzen der Datenschutzrechte erforderlich.

Der im Hintergrund gestartete Helfer fragt nie ungefragt nach einer Berechtigung. Fehlt sie, zeigt die App einen Hinweis und die Kamera läuft weiter. Bei Autostart den Test im gleichen Benutzerkonto durchführen; nach Änderung des LaunchAgent-Pfads den Dienst neu starten. Eine gesperrte Sitzung oder ein anderer Startkontext kann die Audioberechtigung beeinflussen.

## 3. Lokal einschalten

In deiner bestehenden `.env` diese optionalen Werte ergänzen:

```dotenv
PRESENCE_AUDIO_ENABLED=true
PRESENCE_AUDIO_DEVICE_UID=
PRESENCE_AUDIO_THRESHOLD_DB=-42
PRESENCE_AUDIO_MARGIN_DB=8
```

Leere UID verwendet den macOS-Standardeingang. Für ein bestimmtes Mikrofon die vollständige UID aus `presence:audio:list` eintragen; keine Gerätenamen raten. Doppelte gleichnamige `.env`-Einträge vermeiden. Nach Änderungen `npm start` bzw. den vorhandenen Dienst neu starten. `PRESENCE_ENABLED=true` und die bisherige Kamerakonfiguration bleiben Voraussetzung. Audio kann keine deaktivierten Lichtaktionen freischalten.

Fünf Sekunden lang wird der Grundpegel eingemessen. Gleichmäßiges Lüftergeräusch wird anschließend als Hintergrund nachgeführt. Zwei auffällige Pegelereignisse innerhalb von vier Sekunden sind nötig. Niedrigerer `THRESHOLD_DB` (z. B. −48) reagiert empfindlicher; größerer `MARGIN_DB` (z. B. 12) verlangt einen stärkeren Abstand zum Hintergrund. Erst unter **Devices → Präsenz** beobachten und mit ruhigem Sitzen, Sprechen und laufender Musik prüfen. Audio ist kein Ersatz für einen freien Blick der Kamera. Zum Abschalten `PRESENCE_AUDIO_ENABLED=false` setzen und den Dienst neu starten.

## Datenschutz und Grenzen

macOS zeigt seinen üblichen Mikrofonindikator, solange der Helfer läuft. Keine Pegelhistorie oder Geräte-UID wird im Aktionsjournal gespeichert. Das LAN-Status-API zeigt nur den momentanen Pegel, Grundpegel und den Zeitpunkt der letzten Aktivität. Mikrofoneingangsfehler blockieren die Kamera nicht. Schließen der App beendet den Audio-Helfer. Demo öffnet unabhängig von Konfiguration niemals ein echtes Mikrofon.

Auf dem MacBook wurden Kompilierung, signierter Helfer-Selbsttest und die Logik mit simulierten Pegeln geprüft. **Kein MacBook-Mikrofon wurde geöffnet oder freigegeben.** Ob dein Audio-Jack-Mikrofon am Mac mini erkannt wird, muss dort mit den obigen Schritten geprüft werden.

Quellen: [Apple: Mac mini M1 (2020), technische Daten](https://support.apple.com/en-ie/111894), [Apple: Mikrofonfreigabe für macOS-Capture-Apps](https://developer.apple.com/documentation/bundleresources/requesting-authorization-for-media-capture-on-macos), [Apple: AVFoundation-Medienerfassung und Audiopegel](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/AVFoundationPG/Articles/04_MediaCapture.html).
