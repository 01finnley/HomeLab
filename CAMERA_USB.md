**Seit v0.20:** [Ereignisvideos mit optionalem Logitech-Mikrofon und 48-Stunden-Bereinigung](RECORDING.md). Der Live-Rückblick im RAM und die Pegelauswertung bleiben getrennt.

**Neu in v0.18:** Kamera-Livebilder und 30-Sekunden-Rückblick unter Devices, optional schwebend im Zimmer. Der Live-Rückblick bleibt im RAM. Seit v0.19 speichert das separate Anwesenheitsjournal lokale Momentaufnahmen: [PRESENCE_LOG.md](PRESENCE_LOG.md). Anleitung: [CAMERA_VIEW.md](CAMERA_VIEW.md).

# Logitech-USB-Kamera als zweite Perspektive

Die zweite Kamera wird **direkt am Mac mini** über macOS AVFoundation eingebunden. Keine zusätzliche Streaming-App, keine Kamera-Portfreigabe und kein Cloud-Dienst nötig. Sie ergänzt die vorhandene WallPanel-Kamera unter `10.0.10.33:2971/camera/stream`. Eine der Kameras darf eine Person bestätigen; gültige Abwesenheit erfordert aktuelle, ausreichend helle und auswertbare Bilder von **beiden** aktivierten Kameras. Wenn eine Kamera ausfällt und die andere niemanden sieht, bleibt die Anwesenheit unbekannt und die Lichter werden nicht wegen vermeintlicher Abwesenheit ausgeschaltet.

## Auf dem Mac mini einrichten

1. Logitech anschließen. Andere Programme schließen, die sie belegen. Die macOS-Kamerafreigabe später im Benutzerkonto erteilen, unter dem die Web-App läuft.
2. Neue ZIP auf dem Mac mini entpacken, bisherige `.env`, `certs/`, `data/` übernehmen. Im neuen Projektordner:

```sh
npm run presence:setup
npm run presence:usb:setup
npm run presence:usb:list
npm run presence:usb:authorize
```

`presence:setup` baut den erweiterten Vision-Helfer. `presence:usb:setup` baut und lokal signiert `.presence/ObserverCamera.app`. Bis zu diesem Punkt wird keine Kameraaufnahme gestartet. `list` zeigt Kameranamen mit ihren **UIDs**, damit nicht versehentlich ein anderes Gerät benutzt wird. `authorize` fordert gezielt die macOS-Kameraberechtigung an. Unter Datenschutz & Sicherheit → Kamera gegebenenfalls **Observer Camera** oder den startenden Terminal-/Node-Prozess freigeben; die Zuordnung hängt vom macOS-Startkontext ab. Nach Rebuild, Pfadwechsel oder Autostart kann eine erneute Freigabe erforderlich sein.

3. Die vollständige UID der Logitech aus der Liste lokal in `.env` setzen. Noch nicht aktivieren:

```dotenv
PRESENCE_USB_ENABLED=false
PRESENCE_USB_DEVICE_UID=HIER_DIE_LOGITECH_UID_AUS_DER_LISTE
```

4. `npm run presence:usb:check` ausführen. Der Test öffnet genau diese Kamera, empfängt ein Bild und beendet sich. Ausgabe: Bildmaße und Bytezahl, **kein Bildinhalt**. Es wird keine Datei geschrieben und kein Licht geschaltet. Er kann bis zu zwölf Sekunden auf das erste Bild warten.
5. Für den gemeinsamen Test in `.env` setzen:

```dotenv
PRESENCE_ENABLED=true
PRESENCE_USB_ENABLED=true
PRESENCE_ACTIONS_ENABLED=false
```

Dann `npm start`. Unter **Kosmos → Devices → Präsenz** werden Tablet und Logitech getrennt angezeigt. Nacheinander nur im Blickfeld der Tablet-Kamera, nur im Blickfeld der Logitech und außerhalb beider Blickfelder testen. Bei gemeinsamer Abdeckung zählt ein Mensch nicht automatisch doppelt. Der Nebel verwendet die Perspektive mit der stärkeren Erkennung, keine behauptete Triangulation. Wenn die Tests passen, die bisherige Lichtfreigabe `PRESENCE_ACTIONS_ENABLED=true` wiederherstellen und neu starten.

## Ausrichtung für den Personen-Nebel

Nach deiner Angabe steht die Logitech beim Tablet und zeigt **quer in die Raummitte**. Diese ungefähre Richtung ist voreingestellt:

```dotenv
PRESENCE_USB_CAMERA_X=126
PRESENCE_USB_CAMERA_Z=147
PRESENCE_USB_CAMERA_YAW_DEGREES=-41
PRESENCE_USB_CAMERA_HFOV=70
PRESENCE_USB_CAMERA_VFOV=55
PRESENCE_USB_CAMERA_MIRRORED=false
```

Nur anpassen, wenn die grobe Anzeige falsch liegt. Einheiten: Zentimeter im Raum-Modell, X links/rechts, Z von Fenster/Bett (−175) zum Arbeitsplatz (+175). Yaw 0 blickt zum Fenster, −90 nach links. Der Bildwinkel hängt vom Logitech-Modell ab und ist noch geschätzt. Links/rechts kann mit `MIRRORED` korrigiert werden. Eine feste Kamera und grobe Winkel ergeben keine vermessene Tiefe. Zwei nahe beieinander stehende Kameras verbessern vor allem die **Abdeckung**, nicht automatisch die räumliche Genauigkeit. Möglichst unterschiedliche Sichtfelder mit einer Überlappung wählen und direkte Sicht auf Monitorbilder/Spiegel reduzieren.

## Betrieb und Grenzen

- Etwa ein USB-Bild pro Sekunde, maximal 1280 Pixel an der langen Kante. Die Kamera kann intern schneller laufen; übergeben wird nur die reduzierte Rate. Die beiden Analysen laufen je Intervall gemeinsam, ohne überlappende Gesamtprüfungen. Mehr Rechenlast kann die tatsächliche Prüfrate reduzieren.
- USB-Bilder und das jeweils letzte JPEG liegen kurzzeitig ausschließlich im RAM. Kein Bildarchiv, kein Kamerastream im Browser, keine Audioerfassung durch den USB-Helfer. Das optionale Mikrofon bleibt eine separate Freigabe nach [AUDIO.md](AUDIO.md).
- Der Hintergrundhelfer fordert nie selbst eine neue Kameraberechtigung an. Bei fehlender Freigabe oder abgezogener Kamera zeigt die App den Fehler. Ein langsamer Wiederanlauf versucht nach 30 Sekunden erneut zu verbinden.
- Einzelne Personen können durch Verdeckung, Dunkelheit oder ungünstige Haltung weiterhin übersehen werden. Teste die entscheidenden Sitz-/Liegepositionen im reinen Beobachtungsmodus. Kein Sicherheits- oder Alarmprodukt.
- Um wieder nur die Tablet-Kamera zu benutzen: `PRESENCE_USB_ENABLED=false`, Backend neu starten. Nach dem Abschalten wird Abwesenheit wie bisher nur anhand des Tablets bewertet.
- Der Code wurde auf dem MacBook kompiliert und mit simulierten USB-Bildern/Fehlern getestet. Die tatsächliche Logitech am Mac mini wurde von hier **nicht geöffnet oder hardwareseitig geprüft**. Die Einrichtung erzeugt passende Binärdateien erst auf dem Zielgerät; `.presence/` nicht vom MacBook kopieren.

Quellen: [Apple: AVCaptureVideoDataOutput](https://developer.apple.com/documentation/avfoundation/avcapturevideodataoutput), [Apple: Berechtigungen für Medienerfassung](https://developer.apple.com/documentation/avfoundation/requesting-authorization-to-capture-and-save-media).
