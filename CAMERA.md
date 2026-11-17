**Seit v0.20:** [Ereignisvideos mit optionalem Logitech-Mikrofon und 48-Stunden-Bereinigung](RECORDING.md). Der Live-Rückblick im RAM und die Pegelauswertung bleiben getrennt.

**Neu in v0.18:** Kamera-Livebilder und 30-Sekunden-Rückblick unter Devices, optional schwebend im Zimmer. Der Live-Rückblick bleibt im RAM. Seit v0.19 speichert das separate Anwesenheitsjournal lokale Momentaufnahmen: [PRESENCE_LOG.md](PRESENCE_LOG.md). Anleitung: [CAMERA_VIEW.md](CAMERA_VIEW.md).

# Kamera und Personenerkennung · auf dem Mac mini

Ab v0.15 ist die Erkennung implementiert. v0.17 prüft zusätzlich lokale Körperposen mit mehreren ausreichend sicheren Körperpunkten. Bei mäßig dunklen Bildern erfolgt ein zweiter, maßvoll aufgehellter Analyseversuch; die Dunkelheitsprüfung nutzt weiterhin das Originalbild. Das verbessert die Auswertungsmöglichkeiten, garantiert aber keine Erkennung jeder Person. Nach dem Update `npm run presence:setup` erneut ausführen. Das MacBook dient zum Entwickeln und Kopieren der ZIP. **Kameraabfrage, Apple-Vision-Erkennung und Lichtautomatik laufen später im Node-Backend auf deinem Mac mini**, auch ohne geöffneten Browser. Der Mac mini muss eingeschaltet sein und die App muss laufen. Keine Cloud und kein kostenpflichtiger Erkennungsdienst nötig.

## 1. Neue ZIP auf den Mac mini kopieren

ZIP entpacken. Deine bisherige `.env`, `certs/` und `data/` in den neuen Projektordner übernehmen; gegebenenfalls `services.json` ebenfalls. `.env` mit `chmod 600 .env` schützen. Im neuen Ordner einmal:

```sh
npm run devices:setup
npm run presence:setup
```

Alternativ die Dateien `scripts/devices-setup.command` und `scripts/presence-setup.command` doppelt anklicken. Die Einrichtung erzeugt die Tapo-Umgebung bzw. `.presence/presence-vision` **auf diesem Mac**. Diese Ordner vom MacBook nicht mitkopieren. Der Erkennungshelfer wird aus dem mitgelieferten Swift-Quelltext gebaut, passend zur Architektur des Mac mini. Voraussetzung: macOS 12+, Node.js 22+ und Apples Command Line Tools. Wenn der Compiler fehlt, einmal `xcode-select --install` ausführen, die Installation abschließen und die Einrichtung erneut starten. Keine zusätzliche Python- oder KI-Modellinstallation für die Kamera nötig.

## 2. WallPanel auf dem Fire-Tablet

- Kamera-Berechtigung für WallPanel Pro in Fire OS erlauben.
- In WallPanel HTTP/REST und ausdrücklich **MJPEG-/Video-Streaming** einschalten. Die API allein reicht nicht. Je nach App-Version heißen die Optionen anders.
- Frontkamera wählen, wenn sie den Raum sieht. 640×480 oder 1280×720 verwenden. Audio wird nicht benötigt. Tablet so ausrichten, dass auch der Schreibtisch und Sitzbereich im Bild sind.
- Andere Kamera-Apps schließen, anschließend WallPanel neu starten. Kamera nicht gleichzeitig über mehrere Apps verwenden.
- Tablet im WLAN lassen; falls vorhanden Akkuoptimierung für WallPanel ausschalten. Ob der Stream bei ausgeschaltetem Display weiterläuft, muss auf diesem Fire-OS-Gerät geprüft werden. Für den ersten Test Display eingeschaltet lassen.
- Bild vom Mac mini aus kurz unter `http://10.0.10.33:2971/camera/stream` öffnen; danach den Vorschau-Tab wieder schließen. So bleibt der begrenzte Streamplatz für die Automatik frei.

**Aktueller Verbindungsstand (25.10.2026):** Nach deiner Kamerakorrektur wurden vom MacBook erfolgreich ein vollständiges JPEG und anschließend vier weitere aktuelle Bilder direkt über den Tablet-Stream empfangen und lokal mit Apple Vision ausgewertet. Alle vier Auswertungen lieferten kein Personensignal; die Bildhelligkeit war ausreichend. Keine Bilder gespeichert und keine echten Lichtbefehle gesendet. Ein positiver Personentest und der tatsächliche automatische Lichtwechsel auf dem Mac mini müssen dort mit einer Person im Sichtfeld geprüft werden. Der anfangs gemeldete HTTP-503-Fehler besteht im abschließenden Verbindungstest nicht mehr. Bei erneutem HTTP 503 helfen die obigen Streaming-/Berechtigungsprüfungen.

## 3. Erst beobachten

Die folgenden neuen Zeilen einmal an deine bestehende `.env` anhängen (bereits vorhandene gleichnamige Zeilen bearbeiten):

```dotenv
PRESENCE_ENABLED=true
PRESENCE_ACTIONS_ENABLED=false
PRESENCE_CAMERA_URL=http://10.0.10.33:2971/camera/stream
PRESENCE_TARGETS=wiz,tapo
PRESENCE_EMPTY_SECONDS=10
PRESENCE_DIM_SECONDS=3
PRESENCE_DIM_LEVEL=15
PRESENCE_CONFIDENCE_PERCENT=60
PRESENCE_MANUAL_SECONDS=600
```

Falls der Kameraserver HTTP-Basic-Anmeldung verlangt, Benutzer/Passwort nur lokal in `PRESENCE_CAMERA_USERNAME` und `PRESENCE_CAMERA_PASSWORD` setzen oder die entsprechenden `*_FILE`-Variablen für geschützte Dateien verwenden. Keine Zugangsdaten in die URL schreiben.

Im Projektordner auf dem **Mac mini**:

```sh
npm run presence:check
npm start
```

`presence:check` lädt genau ein Bild in den Arbeitsspeicher, prüft die Erkennung und beendet sich. Es speichert kein Bild und schaltet kein Licht. `npm run presence:check -- --camera-only` prüft nur den Bildempfang.

Im Browser: **Kosmos → Devices → Präsenzanzeige** unter „Dein Raum. Dein Licht.“. Prüfe dort, ob du beim Betreten, Sitzen und Verlassen richtig erkannt wirst. „Nur beobachten“ bedeutet, dass noch keine automatischen Lichtbefehle freigegeben sind. Unsichere, zu dunkle oder verdeckte Bilder gelten als **unbekannt**, nicht als leer.

## 4. Lichtautomatik freigeben

Wenn die Beobachtung zuverlässig funktioniert, App stoppen und in `.env` setzen:

```dotenv
PRESENCE_ACTIONS_ENABLED=true
DEVICES_ENABLED=true
DEVICES_ACTIONS_ENABLED=true
```

Dann `npm start`. Deine bisherigen WiZ-/Tapo-Einstellungen bleiben erforderlich. Beide Geräte zunächst einzeln in Devices manuell prüfen; insbesondere die Tapo-Umgebung im neuen Ordner einrichten.

- Zwei aufeinanderfolgende Personenerkennungen schalten die freigegebenen, erreichbaren Lichter ein. Seit v0.16 wird ungefähr ein aktuelles Bild pro Sekunde angestrebt, ohne überlappende Prüfungen. Dauert die Verarbeitung länger, sinkt die tatsächliche Rate. `PRESENCE_INTERVAL_MS` ist zwischen 500 und 5000 einstellbar.
- Bei bereits eingeschaltetem Licht bleibt die Helligkeit erhalten. Ausgeschaltetes Licht verwendet seine gemeldete letzte Helligkeit oder `PRESENCE_ON_LEVEL=70`. Farbe und Weißmodus bleiben erhalten.
- Mindestens drei gültige Leerbilder und zehn Sekunden durchgehende Abwesenheit führen zum Dimmen auf höchstens 15 %. Nach mindestens drei weiteren Sekunden und einer weiteren gültigen Leerprüfung geht das Licht aus. Netzwerk- und Prüfintervalle können die tatsächliche Zeit verlängern.
- Rückkehr während des Dimmens oder nach dem Ausschalten stellt die zuvor übernommene Helligkeit wieder her.
- **Nach einem Neustart mit leerem Raum werden vorhandene Lichter nicht sofort übernommen/ausgeschaltet.** Die Automatik übernimmt ein Licht erst nach erkannter Anwesenheit.
- Manuelles Schalten/Farbändern in dieser Web-App pausiert die gesamte Lichtautomatik zehn Minuten. „Fortsetzen“ beendet die Pause und verlangt neue Personenerkennungen. Änderungen über Hersteller-Apps werden nicht als manueller Vorrang erkannt; dafür vorher hier pausieren.
- Kameraausfall, ungültige Bilder oder über acht Sekunden bytegleich eingefrorene Bilder unterbrechen den Abwesenheitszähler. Bereits gedimmtes Licht bleibt dann auf diesem Stand; es wird nicht wegen des Fehlers ausgeschaltet.
- Nicht bestätigte Lichtbefehle werden nicht automatisch wiederholt. „Geräte prüfen“ verlangt eine bewusste Fortsetzung. Alle Lichtaktionen werden im bestehenden lokalen Audit protokolliert; keine Bilder oder Personenmerkmale im Log.
- Hue bleibt enthalten, kann ohne Bridge/Bluetooth-Anbindung aber nicht automatisch geschaltet werden. `PRESENCE_TARGETS=wiz` oder `tapo` begrenzt die Automatik auf ein Licht.

Kameraerkennung ist keine Garantie: verdeckte oder schlafende Personen, Gegenlicht, sehr schwaches Licht, Spiegel und Personen auf Displays können falsche Ergebnisse verursachen. Vor dem Dauerbetrieb mit deiner Sitzposition testen. Bei Bedarf Abwesenheit auf beispielsweise `PRESENCE_EMPTY_SECONDS=30` erhöhen; die Mindestdauer beträgt zehn Sekunden. Die Confidence-Schwelle ist zwischen 30 und 95 % einstellbar.

## Alternative Kamera-App

Wenn WallPanel kein stabiles Bild liefert, kann **IP Webcam von Pavel Khlebovich** als separater Kameraserver dienen. Ausschließlich aus einer vertrauenswürdigen offiziellen Bezugsquelle installieren; Verfügbarkeit/Kompatibilität auf Fire OS prüfen. In der App Videoauflösung setzen, Frontkamera wählen und „Start server“ verwenden. Cloud/Ivideon ist für diese lokale Anbindung nicht erforderlich. Den tatsächlich angezeigten Stream übernehmen, typischerweise:

```dotenv
PRESENCE_CAMERA_URL=http://10.0.10.33:8080/video
```

Die Web-App auf dem Tablet kann dann weiterhin WallPanel anzeigen. Dort Kamera-/Bewegungsfunktionen deaktivieren, damit die Kamera nur von IP Webcam benutzt wird. Ob Fire OS den Kameraserver beim Wechsel zu WallPanel im Hintergrund weiterlaufen lässt, muss vor Ort getestet werden; keine unbelegte Dauerbetriebszusage. Wenn Fire OS ihn beendet, ist eine eigene kleine lokale IP-Kamera die verlässlichere unabhängige Quelle. Die Anbindung akzeptiert JPEG oder MJPEG, kein RTSP/HLS.

## Betrieb und Datenschutz

Bilder gehen vom Tablet ausschließlich an den Mac mini, werden dort mit Apple Vision als allgemeine Personenpräsenz geprüft und verworfen. Keine Gesichtserkennung, Identifizierung, Videoaufzeichnung oder Weitergabe an einen externen Dienst. Die Browseroberfläche erhält nur Status und anonyme Erkennungswerte. Bitte anwesende Personen über die aktive Kamera informieren. Kamera und App bleiben im LAN/VPN; keine Router-Portfreigabe. Der lokale HTTP-Stream ist unverschlüsselt, sofern die Kamera kein vertrauenswürdiges HTTPS anbietet. HTTPS-Prüfung wird nicht deaktiviert.

Für Start nach Anmeldung siehe `scripts/launchagent.example.plist` und README: Node-Pfad und **neuen Projektpfad auf dem Mac mini** einsetzen. Ein bestehender LaunchAgent muss beim Versionswechsel auf diesen Pfad zeigen. Der Browser muss dafür nicht geöffnet sein. Im Schlafmodus des Mac mini läuft keine Erkennung.

Quellen: [WallPanel: MJPEG-Streaming](https://github.com/thecowan/wallpanel-android/wiki/MJPEG-Video-Streaming), [IP-Webcam-Einrichtung und /video-Endpunkt](https://www.mathworks.com/help/matlab/supportpkg/acquire-images-from-an-ip-camera-android-app.html), [Apple Vision: Erkennung von Personen](https://developer.apple.com/videos/play/wwdc2021/10040/), [Apple: upperBodyOnly](https://developer.apple.com/documentation/vision/vndetecthumanrectanglesrequest/upperbodyonly).

## Raumkino und Personen-Nebel ab v0.16

Unter `/room` startet die große automatische Anzeige fürs Tablet. Dafür den Helfer einmal erneut auf dem Mac mini einrichten. Aktuelle Personenbereiche bleiben anonyme, kurzlebige Positionsschätzungen. Anleitung und Einschränkungen: [ROOM_DISPLAY.md](ROOM_DISPLAY.md).

## Optionaler Ton statt verkürzter Sicherheitsregeln

Das Mikrofon am Mac mini kann kurze Kameralücken unterstützen. Keine Tondateien, keine Spracherkennung, kein Lichtanschalten durch Geräusche allein. Einrichtung, Grenzen und Eingangsprüfung: [AUDIO.md](AUDIO.md). Die 10-Sekunden-Regel gilt bei kontinuierlich gültiger Abwesenheit ohne unterstützende Tonaktivität; ein Audio-Halt ist auf höchstens 45 Sekunden seit der letzten sicheren Sichtung begrenzt.

[Apple: Körperposen in Bildern erkennen](https://developer.apple.com/documentation/vision/detecting-human-body-poses-in-images).


**Zweite Kamera:** Logitech per USB am Mac mini wird zusätzlich unterstützt. Auf dem Mac mini `npm run presence:usb:setup`, `npm run presence:usb:list`, `npm run presence:usb:authorize`; die genaue UID lokal setzen und `npm run presence:usb:check` ausführen. Danach optional `PRESENCE_USB_ENABLED=true`. Eine positive Sichtung reicht, Abwesenheit braucht beide gültigen Bilder. Blickrichtung quer in die Raummitte ist grob voreingestellt. **[Vollständige Einrichtung](CAMERA_USB.md)**.
