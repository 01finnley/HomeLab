# Zwei getrennte Daueranzeigen · v0.21

**`/room`** ist weiterhin das reine Raumkino. **`/show`** kombiniert es mit Wetter, einem Raumüberblick, Stadtgeschichten und eigenen Texten. Die Uhr und der Anwesenheitsstatus bleiben bei beiden sichtbar. Auf Home sowie in Devices sind beide Modi direkt erreichbar. Alle Show-Einstellungen stehen in [SHOW.md](SHOW.md).

---

**Neu in v0.18:** Kamera-Livebilder und 30-Sekunden-Rückblick unter Devices, optional schwebend im Zimmer. Bilder bleiben im RAM; keine Aufnahmen auf Datenträger. Anleitung: [CAMERA_VIEW.md](CAMERA_VIEW.md).

# Raumkino · automatisch auf dem Tablet

Der neue eigenständige Modus zeigt ausschließlich dein Zimmer, eine große Uhr und den aktuellen Anwesenheitsstatus. Während der Fahrt wird jeweils ein Gerät mit großem, frei schwebendem Namen eingeblendet. Keine Serverwerte, Kategorien, Statistiken oder Steuerkarten verdecken die Ansicht.

## Auf dem Mac mini installieren

ZIP auf den **Mac mini** kopieren und entpacken. `.env`, `certs/`, `data/` und gegebenenfalls `services.json` aus deinem bisherigen Ordner übernehmen. Im neuen Projektordner:

```sh
npm run devices:setup
npm run presence:setup
npm start
```

Die erneute Einrichtung des Erkennungshelfers aktiviert die zusätzliche Körperposen-Prüfung und Analyse dunkler Bilder. Der Helfer wird auf dem Mac mini gebaut; keine vom MacBook kopierte `.presence/` oder Python-Umgebung verwenden. Deine bisherigen Zugangsdaten bleiben ausschließlich in deiner lokalen `.env`.

In der Web-App: **Kosmos → Devices → ▷ Raumkino**. Oder direkt `/room` öffnen. Bei deiner bisher genannten Mac-mini-Adresse:

```text
http://10.0.10.7:3100/room
```

`10.0.10.7` gegebenenfalls durch die aktuelle Mac-mini-IP ersetzen. Für das Tablet muss die App wie bisher aus dem LAN erreichbar sein (`BIND_HOST=0.0.0.0`, genaue Mac-mini-Adresse samt Port in `ALLOWED_HOSTS`, erlaubtes Managementnetz in `ALLOWED_CIDRS`). Keine Router-Portfreigabe erforderlich.

## WallPanel als dauerhafte Anzeige

1. Die obige Adresse in WallPanel Pro als Start-/Dashboard-Adresse eintragen.
2. WallPanels randlose Anzeige und „Bildschirm eingeschaltet lassen“ aktivieren, soweit diese Optionen in deiner Version vorhanden sind. Der normale Browser kann auf einer unverschlüsselten LAN-Adresse nicht zuverlässig selbst das Einschlafen verhindern.
3. Die vorhandene Kamera-/MJPEG-Freigabe eingeschaltet lassen. Eine zweite Kamera-App darf die gleiche Kamera nicht gleichzeitig belegen.
4. Einmal laden: Die Raumfahrt beginnt automatisch. Auf dem Mac mini muss das Node-Backend weiterlaufen; ein geöffnetes Browserfenster auf dem Mac mini ist nicht erforderlich.

Die gleiche Seite funktioniert auf iPad, Handy oder dem Zimmermonitor, im Hoch- und Querformat. Die Browser-Uhr zeigt Europe/Berlin einschließlich Sommer-/Winterzeit. Nach Hintergrundwechsel lädt die Seite frische Zustände; während sie verborgen ist, pausiert die Darstellung. Die Erkennung im Backend arbeitet unabhängig davon weiter.

Antippen, Mausbewegung oder eine Taste zeigen kurz die Bedienelemente. Sie verschwinden danach wieder. `Leertaste` pausiert/startet die Fahrt, `F` aktiviert Vollbild, soweit der Browser es unterstützt. „Nebel“ blendet die geschätzte Personenposition aus/ein, „Zurück“ öffnet die Geräteansicht. Bei reduzierter Bewegung in den Betriebssystem-Einstellungen startet die Ansicht ohne Kamerafahrt; sie lässt sich über Play bewusst einschalten.

## Häufigere aktuelle Kamerabilder

Die neue Version peilt standardmäßig **ein Bild pro Sekunde** an, statt bisher nach jeder Prüfung noch zwei Sekunden zu warten. Es gibt keine parallelen Erkennungsaufträge; dauert eine Auswertung länger, wird langsamer geprüft. Alle Bilder bleiben kurz im Arbeitsspeicher. Es entstehen keine Kameraaufnahmen oder Bildarchive.

Optional in `.env`:

```dotenv
PRESENCE_INTERVAL_MS=1000
```

Erlaubt sind 500–5000 ms. Auf dem MacBook lag die reine Stream-/Erkennungskette beim abschließenden Test für vier Bilder zwischen etwa 0,4 und 1 Sekunde. Das ist keine Geschwindigkeitsgarantie für den Mac mini oder das Tablet-WLAN. Häufigere Bilder ändern weder den zehnsekündigen Abwesenheitszähler noch die bestehenden Schutzregeln der Lichtautomatik.

Anwesenheitsstatus und Nebel benötigen die bereits vorhandene Kameraeinrichtung: `PRESENCE_ENABLED=true`; die Freigabe echter Lichtaktionen bleibt getrennt in `PRESENCE_ACTIONS_ENABLED`. Wenn nur die Anzeige gewünscht ist, kann die Lichtsteuerung deaktiviert bleiben. [CAMERA.md](CAMERA.md) enthält die vollständige Einrichtung.

## Was der Personen-Nebel bedeutet

Bei sicher erkannter Person erscheint ein weicher, bewegter Nebelbereich im Zimmer. Die Auswertung nutzt den erkannten Oberkörper im Kamerabild: Bildposition links/rechts und scheinbare Größe ergeben einen **grob geschätzten Bereich** im Modell. Es handelt sich nicht um eine vermessene Personenposition oder einen 3D-Scan. In der Anzeige steht deshalb „Position grob geschätzt“.

Voreinstellung: Tablet auf dem Regal neben dem Schreibtisch, Blick Richtung Bett/Fenster. Diese Annahme entspricht dem bisher beschriebenen Standort; diese Blickrichtung wurde von dir bestätigt. Mehr Bilder aus demselben festen Blickwinkel aktualisieren den Aufenthalt, können aber keine verdeckten Raumteile rekonstruieren. Spiegelungen, Displays, abgeschnittene oder sitzende Personen und unbekannter Bildwinkel beeinflussen die Schätzung. Es gibt keine Identifizierung oder Zuordnung von Personen über längere Zeit.

Falls der Nebel auf der falschen Seite liegt oder die Kamera anders steht, kannst du ihn über „Nebel“ ausblenden; Uhr und Anwesenheit funktionieren weiter. Für die grobe Kalibrierung sind folgende **optionale** Einstellungen vorgesehen:

```dotenv
PRESENCE_CAMERA_X=126
PRESENCE_CAMERA_Z=147
PRESENCE_CAMERA_YAW_DEGREES=-13
PRESENCE_CAMERA_HFOV=70
PRESENCE_CAMERA_VFOV=55
PRESENCE_CAMERA_MIRRORED=false
```

Koordinaten sind die Maße des bestehenden Zimmermodells: X im nutzbaren Bereich von −155 bis +155, Z von −175 (Fenster/Bett) bis +175 (Arbeitsplatz/Tür). Yaw 0 zeigt in Richtung Fenster, 180 in Richtung Schreibtisch; positive Winkel drehen den Blick Richtung +X. X/Z beschreiben die Kameraposition. HFOV/VFOV sind geschätzte horizontale/vertikale Bildwinkel in Grad. `MIRRORED=true` vertauscht links/rechts, falls der Stream gespiegelt ist. Nach Änderungen das Backend neu starten. Ohne tatsächliche Kalibrierung bleibt die Ortung ungefähr.

Nebel wird nur mit frischer, bestätigter Personenerkennung gezeichnet. Bei Abwesenheit, unklarem Bild oder veralteter Verbindung verschwindet er wieder. Kameraausfall zeigt „Anwesenheit unklar“ und löst weiterhin kein Ausschalten wegen vermeintlicher Abwesenheit aus. Ist der alte Helfer noch installiert, kann die Person erkannt werden, ohne dass eine Position verfügbar ist; dann erneut `npm run presence:setup` ausführen.

Die Demoversion verwendet eine ausdrücklich als Demo markierte simulierte Person und simulierte Lichtfarben. Die echte Kamerakette wurde auf dem MacBook ohne Lichtbefehle geprüft; es kam dabei kein Personensignal zurück. Die räumliche Zuordnung einer echten Person muss daher nach dem Umzug auf den Mac mini vor Ort geprüft werden.

## Optional: Geräuschpegel

[AUDIO.md](AUDIO.md) beschreibt das Mikrofon am Mac mini. Kurz nach einer sicheren Sichtung kann Ton eine Erkennungslücke stützen. Dann lautet der Status „Anwesenheit vermutet“, ohne Nebelposition. Ton allein schaltet keine Lichter ein. Der Modus zeigt weiterhin nur Zimmer, Uhrzeit und Anwesenheit.

## Zweite Perspektive

Die Logitech-USB-Kamera am Mac mini ergänzt den Blick des Tablets. [CAMERA_USB.md](CAMERA_USB.md) enthält die Einrichtung. Anwesenheit wird aus beiden Blickwinkeln geprüft; im Raumkino bleiben nur Zimmer, Uhr und Status sichtbar.
