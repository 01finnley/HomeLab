# Beamer-Ambilight · v0.22

**`/ambilight`** verbindet den Bildbereich deiner Leinwand mit **ausschließlich der WiZ-Kette**. Als Quelle dient fest die vorhandene **Logitech-USB-Kamera am Mac mini**. Tapo und Hue werden nicht synchronisiert.

## Einrichtung auf dem Mac mini

Deine bisherigen Kamera- und WiZ-Einstellungen weiterverwenden. Logitech muss wie bisher ausgewählt, freigegeben und erreichbar sein: `PRESENCE_USB_ENABLED=true`, bestehende `PRESENCE_USB_DEVICE_UID`, `CAMERA_VIEW_ENABLED=true` (oder wie bisher über aktivierte Präsenz). WiZ benötigt `DEVICES_ENABLED=true` und `DEVICES_ACTIONS_ENABLED=true`. Keine Passwörter im Browser eingeben.

Im neuen Projektordner **auf dem Mac mini** einmal ausführen:

```sh
npm run ambilight:setup
```

Dieser zusätzliche, kleine Swift-Helfer verarbeitet Bilder ausschließlich im Arbeitsspeicher. Er öffnet weder Kamera noch Mikrofon und braucht keine weitere Aufnahmeberechtigung. Die bestehenden Command Line Tools reichen. Er muss auf dem Mac mini gebaut werden; MacBook-Binärdateien sind nicht in der ZIP enthalten.

Danach den Node-Server neu starten und `/ambilight` öffnen, beispielsweise `http://10.0.10.7:3100/ambilight`, sofern dies weiterhin die freigegebene Mac-mini-Adresse ist. Einstieg auch in Devices → Ambilight oder im Logitech-Kamerafenster. Die Browseransicht funktioniert vom Tablet und Handy aus; die Auswertung läuft auf dem Mac mini.

## Leinwand auswählen

1. Logitech-Bild abwarten. Für eine ruhige Einrichtung lässt sich die Vorschau mit **Bild anhalten** einfrieren. Die spätere Synchronisierung verwendet trotzdem stets aktuelle Kamerabilder.
2. Die vier nummerierten Punkte an die **inneren Ecken** des schwarzen Leinwandrands ziehen: oben links → oben rechts → unten rechts → unten links. Der helle Bildbereich gehört innerhalb die Auswahl.
3. **Foto-Vorlage** übernimmt eine ungefähre Startauswahl aus deinem am 02.11.2026 bereitgestellten Foto. Sie ist keine Messung der aktuellen Kameraposition. Bei geänderter Blickrichtung die Punkte nachstellen.
4. **Leinwand erkennen** bietet, wenn möglich, Rechtecke aus der lokalen Bilderkennung an. Prüfe den Vorschlag vor dem Speichern. Bei verdeckten Rändern, dunklem Bild oder konkurrierenden Rechtecken wie dem Fenster kann die Erkennung scheitern oder das falsche Rechteck vorschlagen. Dein Foto mit der teilweise verdeckten unteren rechten Ecke lieferte keinen sicheren automatischen Treffer; die Foto-Vorlage und manuelle Ecken funktionieren unabhängig davon.
5. Helligkeit, Übergänge und Farbstärke einstellen, **Leinwand & Einstellungen speichern**. Dann den Ambilight-Schalter einschalten.

Auf einem Rechner lassen sich die Ecken auch mit Pfeiltasten verschieben, mit Shift in größeren Schritten. Auf Handy/Tablet direkt an den nummerierten Punkten ziehen. Die Auswahl darf sich nicht kreuzen und muss eine sinnvolle Fläche umfassen. Sie wird lokal und privat in `data/ambilight.json` gespeichert (chmod 600); Demo-Einstellungen liegen separat in `data/demo-ambilight.json`.

Nach dem Versetzen der Kamera neu kalibrieren. Ein deutlich geändertes Bildseitenverhältnis hält die Synchronisierung automatisch an.

## Ruhige Farbübernahme

Der Helfer entzerrt die schräg sichtbare Leinwand, lässt einen kleinen Innenrand aus und mittelt ihre Bildfarben im linearen Farbraum. Sehr dunkle Pixel werden für die Farbrichtung ausgelassen, damit schwarze Bildbalken nicht alles grau machen. Die Bildhelligkeit wird über den gesamten Ausschnitt bestimmt. Belichtung und Weißabgleich der Webcam beeinflussen das Ergebnis; die Kameralösung ersetzt keine direkte digitale Bildabnahme vom Beamer.

- **Maximale Helligkeit:** Obergrenze für die WiZ-Kette, Standard 45 %.
- **Bildhelligkeit folgen:** dunkle Szenen dimmen sanft bis 1 %, ohne ständig aus-/einzuschalten. Ausgeschaltet bleibt die Helligkeit auf der Obergrenze und nur die Farbe folgt.
- **Übergänge:** direkt (150 ms), ausgewogen (350 ms), weich (700 ms), sehr ruhig (1200 ms). Das sind Glättungszeiten, keine garantierten Gesamtlatenzen.
- **Farbstärke:** weniger Farbe oder eine kräftigere Wiedergabe des Farbmittelwerts.

Standard: höchstens **4 WiZ-Aktualisierungen pro Sekunde**, nie überlappende Schreibbefehle, kleine Änderungen werden ausgelassen. Der tatsächliche Takt hängt von Kamera, Bildauswertung und WLAN ab. Native Tests mit JPEG-Testbildern lagen nach Aufwärmen ungefähr bei 94–248 ms pro Auswertung; das ist kein Messwert der kompletten Mac-mini-/Kamera-/WiZ-Kette. Beim ersten Start kann die Auswertung einige Sekunden aufwärmen. „Bildauswertung … ms“ misst die Zeit seit Empfang des Kamerabilds bis zur Farbauswertung, ohne komplette Kamerabelichtung, Glättung und Lampenreaktion.

## Ein/Aus, manuelle Bedienung und Lichtautomatik

- **Einschalten:** nur ausdrücklich über den Schalter und nach gespeicherter Leinwandauswahl. Die WiZ-Kette wird bei Bedarf eingeschaltet.
- **Ausschalten:** laufende Farbbefehle abwarten, vorherigen WiZ-Ein/Aus-, Farb-/Effekt- und Helligkeitszustand soweit gemeldet und bestätigt wiederherstellen. Netzwerkfehler bei der Wiederherstellung bleiben sichtbar.
- **Manuelle WiZ-Änderung:** beendet Ambilight zuerst. Der neue manuelle Befehl hat Vorrang; der alte Zustand wird dabei nicht noch dazwischen wiederhergestellt.
- **Präsenzautomatik:** überspringt während Ambilight ausschließlich die reservierte WiZ-Kette. Die Erkennung und Tapo-Regeln laufen weiter. Nach dem Beenden kann die bestehende WiZ-Präsenzregel bei der nächsten gültigen Erkennung wieder handeln.
- **Kamera-/WiZ-Fehler:** veraltete Bilder, ein möglicherweise eingefrorener Stream oder fehlende Lampenbestätigung halten die Synchronisierung an; kein blindes Weitersenden. Ein erneuter Start erfolgt von Hand.
- **Neustart:** Ambilight startet immer ausgeschaltet. Kalibrierung und Lichtgefühl bleiben gespeichert. Nach Verlassen der Browserseite läuft ein bewusst eingeschaltetes Ambilight auf dem Server weiter und kann von einem anderen freigegebenen Gerät ausgeschaltet werden.

## Optionale .env-Werte

```dotenv
# Capability only: never automatically switches Ambilight on.
AMBILIGHT_ENABLED=true
# 1–5, default 4. Effective rate is limited by the camera and analysis.
AMBILIGHT_FPS=4
```

`AMBILIGHT_ENABLED=false` sperrt den Modus serverseitig. Bisherige .env-Dateien bleiben kompatibel; die Standardfreigabe erlaubt nur das bewusste Einschalten in der Oberfläche und übernimmt keine neue Kamera-/Lichtfreigabe. Der Bildstrom muss bereits wie oben eingerichtet sein. Keine frei wählbaren Kamera-URLs oder Lichtziele in der API.

## Datenschutz und Grenzen

Ambilight selbst speichert keine Kamera-, Video- oder Tondateien, sendet keine Bilder an einen Cloud-Dienst und nutzt keine Gesichtserkennung. Es werden nur Leinwandfarben ausgewertet. Ein unabhängig eingeschaltetes Anwesenheitsjournal und dessen Aufzeichnungen bleiben unverändert; sein Schalter gilt weiterhin separat.

Lokal/LAN/VPN, genaue Host-Freigaben, Origin- und CSRF-Prüfung gelten auch für Kalibrierung und Schalter. Start/Stop werden ohne Bilddaten protokolliert; einzelne Farbbefehle füllen das Aktionsprotokoll nicht. Eine globale mittlere Farbe gilt für die gesamte WiZ-Kette; eine zonenweise oder pixelgenaue Ansteuerung wird nicht behauptet.

Technische Grundlage: [Apple Core Image](https://developer.apple.com/documentation/coreimage/cicontext) und [Apple Vision für Rechtecke](https://developer.apple.com/documentation/vision/vndetectrectanglesrequest).
