# Beamer-Ambilight · v0.23

`/ambilight` wertet die vorhandene Logitech-Kamera am **Mac mini** aus. Standardmäßig folgt ausschließlich die WiZ-Kette. Optional lassen sich eingerichtete LSC-Panels als zweite Bildzone hinzunehmen. Tapo und Hue werden nicht synchronisiert.

## Update und Einrichtung

Bisherige `.env`, `certs/` und gesamten `data/`-Ordner übernehmen. Logitech muss wie bisher ausgewählt/freigegeben sein, Kameraansicht und WiZ-Aktionen müssen bereits erlaubt sein. Keine neuen Kamerafreigaben durch den Farbhelfer.

**Auch von v0.22 unbedingt auf dem Mac mini neu bauen:**

```sh
npm run ambilight:setup
npm start
```

Der neue Helfer liefert ein kleines entzerrtes Farbraster für die lokale Auswertung. Er öffnet selbst keine Kamera und kein Mikrofon. Ein alter v0.22-Helfer wird mit einer sichtbaren Update-Meldung abgewiesen. MacBook-Binärdateien/Umgebungen nicht kopieren. Bei einem neuen Ordner die bisherigen Helfer nach [UPGRADE.md](UPGRADE.md) ebenfalls dort einrichten.

## Gegen den blauen Farbstich

1. `/ambilight` öffnen und den Modus ausschalten. Die vier Punkte an die **inneren Leinwand-Ecken** ziehen, ohne Wand, Panels oder Fußleisten im Ausschnitt. Nummerierte Punkte funktionieren per Touch und Pfeiltasten; Shift verschiebt gröber. Die Foto-Vorlage ist nur eine Startauswahl, die Rechteckerkennung nur ein Vorschlag.
2. **Farbauswahl: Kräftige Bildakzente** verwenden. Anders als der globale Durchschnitt priorisiert sie ähnliche Farbtöne mit hoher Sättigung und blendet schwache graublaue Hintergrundanteile aus. Weiß bleibt weiß, Schwarz dimmt ohne einen weißen Farbblitz. Für eine ruhigere Gesamtmischung bleibt „Ruhiger Durchschnitt“ verfügbar.
3. Auswahl speichern. Ein **vollständig weißes Bild** auf dem Beamer zeigen und **Weißabgleich aufnehmen** drücken. Die Korrektur stammt aus der Logitech-Kamera, nicht aus einem Handyfoto. Starke farbige Raumbeleuchtung kann die Messung beeinflussen; Kamera/Beamer danach unverändert lassen. Bei dunklem oder überbelichtetem Bild wird die Messung abgewiesen.
4. Danach mit roten, grünen und blauen Testbildern prüfen. Farbstärke bei Bedarf etwa 145–165 %, Übergänge 150 oder 350 ms. Eine farbige Szene zum Weißabgleich würde eine falsche Korrektur speichern; mit „Zurücksetzen“ und anschließendem Speichern entfernen.

Die Webcam hat Belichtung, Weißabgleich und ein eigenes Farbprofil. Die Lösung ersetzt keine direkte digitale Bildabnahme vom Beamer. Ein stark überwiegend blaues Bild kann auch im Akzentmodus blau bleiben; die Auswahl erfindet kein andersfarbiges Objekt.

## Regler

- Maximale Helligkeit: gemeinsame Obergrenze, Standard 45 %.
- Bildhelligkeit folgen: dunkle Szenen dimmen sanft bis 1 %. Ausgeschaltet bleibt die Obergrenze fest.
- Übergänge: 150/350/700/1200 ms Glättung, keine garantierte Gesamtlatenz.
- Farbstärke: 50–180 %, als Sättigung angewandt, ohne den Farbton unnötig zu verschieben.
- LSC-Panels dazunehmen: nur nach vollständiger lokaler Einrichtung verfügbar, siehe [LSC.md](LSC.md).

Ohne Panels wird die ganze Auswahl ausgewertet. Mit Panels erhält **WiZ den oberen 65-%-Bereich**, die **Panelgruppe die unteren 45 %**. Eine kleine überlappende Zone verbindet beide Farbstimmungen. Die Panels liegen unter der Leinwand, die WiZ-Kette liefert das Licht rundum. Jede Zone berechnet ihren eigenen Akzent und ihre eigene Bildhelligkeit; eine separate Ansteuerung der sechs einzelnen Quadrate wird nicht behauptet.

## Verbindungsverlust und Bedienung

Der Schalter stellt den gewünschten Zustand dar. **Kamera-, Analyse- oder Lampen-Ausfälle lassen ihn eingeschaltet.** „Verbindung wird wiederhergestellt“ erscheint; neue Versuche folgen mit begrenztem Abstand bis etwa acht Sekunden. Es werden nur frische Kamerabilder verarbeitet und keine alten Farbbefehle nachträglich abgespielt. Während einer Lücke bleibt die zuletzt bestätigte Lichtfarbe stehen. Bei zwei Zielen läuft das erreichbare Ziel weiter.

Ein unverändertes Bild ist bei einem Filmstandbild normal und schaltet den Modus nicht mehr ab. Eine geänderte Kamera-Bildgeometrie hält Farbübertragung an, während der Schalter an bleibt: ausschalten, Ecken neu kalibrieren, speichern. Ein fehlender/veralteter Helfer bleibt entsprechend sichtbar, ohne still eine andere Auswertung zu verwenden.

- Ausschalten wartet laufende Befehle ab, gibt beide Ziele frei und stellt die vorher gelesenen Zustände bestmöglich wieder her. Eine fehlende Bestätigung wird angezeigt.
- Manuelle WiZ-Bedienung oder manuelle Panel-Bedienung bei aktivem Zweizonenmodus beendet Ambilight. Der manuelle Befehl hat Vorrang.
- Die Präsenzautomatik überspringt nur synchronisierte Ziele. Erkennung, Journal und Tapo-Regeln laufen weiter.
- Browser schließen/neuladen ändert den Schalter nicht. **Nach einem vollständigen Backend-Neustart startet Ambilight weiterhin aus**; Kalibrierung, Farbauswahl und Weißabgleich bleiben erhalten.

Standardmäßig höchstens vier Aktualisierungen/s, keine überlappenden Schreibbefehle je Gerät. Der tatsächliche Takt hängt von Kamera, Auswertung, WLAN und Lampen ab. Kein latenzfreier Betrieb wird behauptet. „Bildauswertung … ms“ ist die Zeit seit Kamerabildempfang bis Auswertung, ohne volle Belichtungs-, Glättungs- und Lampenlatenz.

## Kameravorschau und Speicherung

Browseransichten laden jetzt vollständige JPEG-Einzelbilder mit wechselnder Bildrevision, bis zu zwei Bilder/s für Vorschauen und bis zu fünf Bilder/s im großen Kamerafenster. So bleiben beim Neuladen keine unbeendeten Browser-MJPEG-Verbindungen hängen. Laden, Fehler, Timeout und Hintergrund-/Vordergrundwechsel werden behandelt. Der bestehende MJPEG-Endpunkt bleibt kompatibel. Aufnahme und Erkennung verwenden unverändert die gemeinsame Kameraquelle und ihre bisherigen Bildraten; die Vorschau ändert keine Aufzeichnung.

Einstellungen liegen mit Dateimodus 600 in `data/ambilight.json`; Demo getrennt in `data/demo-ambilight.json`. Ambilight speichert keine Kamera-/Video-/Tondateien und überträgt keine Bilder an Cloud-Dienste. Ein separat eingeschaltetes Anwesenheitsjournal bleibt unabhängig.

Optionale bestehende Werte: `AMBILIGHT_ENABLED=false` sperrt die Funktion serverseitig, `AMBILIGHT_FPS=1` bis `5` begrenzt den Takt. Keine frei wählbaren Kameraziele oder Light-Hosts aus dem Browser. Die bestehenden LAN-/Host-/Origin-/CSRF-Grenzen gelten weiter; Bildabrufe haben ein eigenes begrenztes Budget und verbrauchen nicht die Aktions-Anfragen.

Technische Grundlage: [Apple Core Image](https://developer.apple.com/documentation/coreimage/cicontext), [Apple Vision](https://developer.apple.com/documentation/vision/vndetectrectanglesrequest), [TinyTuya](https://github.com/jasonacox/tinytuya).
