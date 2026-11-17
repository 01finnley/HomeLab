# Protokollierung direkt in der App · v0.21

Unter **Devices → Journal → Protokollierung** kannst du neue Ereignisse, Startbilder und Ereignisvideos ein- oder ausschalten. Ausschalten beendet auch eine aktive Tonaufnahme. Der letzte Videoabschnitt wird abgeschlossen; die Schaltfläche zeigt solange die laufende Änderung an. Vorhandene Ereignisse bleiben erhalten und sind weiterhin löschbar; die 48-Stunden-Bereinigung läuft auch bei ausgeschalteter Aufzeichnung weiter.

Die Einstellung gilt auf dem Mac mini für alle Browser und bleibt im privaten Journalindex über einen Neustart hinweg gespeichert. Zum Einschalten müssen PRESENCE_ENABLED und die bestehende Journal-Freigabe (`PRESENCE_LOG_ENABLED`, ohne Eintrag wie bisher an PRESENCE_ENABLED gekoppelt) aktiviert sein. .env-Verbote werden nicht von der Oberfläche übergangen. Bei einem beschädigten/nicht beschreibbaren Journal bleibt der Fehler sichtbar.

Anwesenheitserkennung, Personen-Nebel, Kamera-Liveansichten, 30-Sekunden-Puffer, Pegelauswertung und Lichtautomatik sind davon unabhängig. Ausgeschaltet werden die dauerhafte Anwesenheitsprotokollierung sowie neue Foto-, Video- und Tondateien des Journals. Die Pegelauswertung für Anwesenheit speichert weiterhin keine Tondateien. Nach erneutem Einschalten beginnt ein neues Ereignis erst bei einer neuen visuellen Beobachtung; die ausgeschaltete Zeit wird nicht nachträglich ergänzt.

API-Schreibzugriff bleibt durch LAN/VPN, Host, Origin und CSRF geschützt. Einstellungsänderungen werden ohne Bilder/Töne im Aktionsprotokoll festgehalten.

---

# Aktuell seit v0.20

Das Journal unterstützt nun fortlaufende Ereignisvideos mit optionalem Logitech-Ton, feste **48 Stunden** Aufbewahrung, einzelne Ereignislöschung und getrennte Handy-Listen-/Detailansichten. Die folgenden Angaben dokumentieren die frühere Foto-Version. Für die aktuelle Einrichtung und die wirksamen Grenzen gilt **[RECORDING.md](RECORDING.md)**; insbesondere gilt die frühere 30-Tage-Einstellung nicht mehr.

---

# Anwesenheitsjournal · v0.19

**Kosmos → Devices → Anwesenheitsjournal**, zusätzlich im Präsenzfenster über „Journal öffnen“. Links wählst du einen Aufenthalt; rechts siehst du Beginn, Ende, geschätzte Dauer und die Momentaufnahmen von Tablet und Logitech. Auf dem Handy lässt sich die Aufenthaltsliste seitlich bewegen. Der Datumsfilter verwendet die Zeitzone des jeweiligen Browsers. „Alle Tage“ hebt den Filter auf. Ein offener Eintrag wird alle vier Sekunden aktualisiert.

## Was erfasst wird

- Zwei aufeinanderfolgende positive Kameraprüfungen bestätigen Anwesenheit. Erst dann beginnt ein Eintrag. Als Beginn gilt die erste dieser Sichtungen; das ist kein sekundengenauer Türsensor.
- Pro Anwesenheitsphase wird **ein JPEG je Kamera am Beginn** gespeichert. Aufnahmezeitpunkte werden getrennt angezeigt. Bilder sind nicht zwingend exakt gleichzeitig. Die Bilder kommen aus denselben Quellen wie die bestehende Erkennung; zusätzliche Kamera-Verbindungen werden nicht geöffnet.
- Fehlt eine Perspektive, wird während der ersten zehn Sekunden der bestätigten Phase mit frischen Bildern erneut versucht. Danach bleibt die Perspektive ausdrücklich als fehlend markiert. Ein unlesbares, zu großes oder veraltetes Bild wird nicht gespeichert. Die andere Kamera und das Journal arbeiten weiter.
- Kurze Erkennungslücken gehören zum gleichen Aufenthalt. Erst mindestens drei gültige Leerprüfungen und durchgehend `PRESENCE_EMPTY_SECONDS` (standardmäßig zehn Sekunden) ohne Person schließen den Eintrag. **Endzeit ist der Beginn dieser bestätigten Abwesenheit**, damit die Nachlaufzeit nicht als zusätzliche Aufenthaltsdauer zählt.
- Unsichere/dunkle Bilder sind kein bestätigtes Verlassen. Die Dauer wird bis zur letzten sicheren Sichtung angezeigt. Fehlt mehr als 45 Sekunden eine visuelle Bestätigung, endet der Abschnitt als **„Erfassung unterbrochen“** bei der letzten sicheren Sichtung. Eine Lücke von über 15 Sekunden zwischen Prüfungen unterbricht ebenfalls. Ein Neustart/Beenden und eine rückwärts laufende Systemzeit werden entsprechend markiert. Die nächste bestätigte Sichtung beginnt einen neuen Abschnitt.
- Geräusche allein starten keinen Eintrag. Eine manuell pausierte **Lichtautomatik** stoppt die Kameraerkennung und das Journal nicht. Das Journal funktioniert auch im reinen Beobachtungsmodus ohne Lichtaktionen.

Das Journal beschreibt **anonyme Anwesenheitsphasen im Raum**. Es erkennt keine Namen oder Identitäten und kann bei mehreren Personen keine individuelle Aufenthaltsdauer zuordnen. Kameraabdeckung und Erkennungsfehler beeinflussen die geschätzte Dauer. Keine Gesichtserkennung, keine Tonaufnahmen und keine Video-Dateien. Der bestehende Live-Rückblick von 30 Sekunden bleibt ein separater RAM-Puffer.

## Auf dem Mac mini aktivieren

Deine vorhandene `.env` bleibt kompatibel. Wenn `PRESENCE_ENABLED=true` ist, ist das neue Journal ohne weitere Pflichtwerte aktiv. Für zwei Bilder muss die bereits eingerichtete Logitech weiterhin über `PRESENCE_USB_ENABLED=true` und ihre genaue `PRESENCE_USB_DEVICE_UID` aktiviert sein. Das Journal funktioniert auch mit `CAMERA_VIEW_ENABLED=false`; die Erkennung liefert dann weiterhin die Bilder. Ein deaktiviertes Journal kann schon vorhandene Einträge weiterhin anzeigen.

Optional in `.env`:

```dotenv
PRESENCE_LOG_ENABLED=true
PRESENCE_LOG_RETENTION_DAYS=30
PRESENCE_LOG_MAX_ENTRIES=500
PRESENCE_LOG_MAX_MIB=256
```

Leeres `PRESENCE_LOG_ENABLED` folgt `PRESENCE_ENABLED`. `false` deaktiviert neue Aufzeichnungen. Aufbewahrung: 1–365 Tage, Einträge: 10–2000, Bildspeicher: 16–2048 MiB. Standardmäßig werden abgeschlossene/unterbrochene Abschnitte nach 30 Tagen seit ihrem Ende entfernt. Bei Überschreiten der Anzahl oder des Bildbudgets verschwinden die ältesten abgeschlossenen Einträge früher. Ein laufender Abschnitt bleibt erhalten. Die Obergrenze bezieht sich auf JPEG-Nutzdaten; der kleine Index und temporäre Schreibdateien benötigen zusätzlichen Platz. Bereinigung läuft bei neuen Phasen und spätestens bei der nächsten Prüfung nach einer Minute. Bei ausgeschalteter App läuft keine Bereinigung.

## Speicherung und Update

Lokal im Projektordner auf dem **Mac mini**:

```text
data/presence/index.json
data/presence/<zufällige-UUID>-tablet.jpg
data/presence/<zufällige-UUID>-usb.jpg
```

Der Ordner wird mit Modus **700**, Dateien mit **600** angelegt. Der Prozessbenutzer braucht dort Schreibrechte. Keine pauschalen `chmod 777`-Freigaben nötig. JPEGs und Index werden über temporäre Dateien atomar ersetzt. Einträge werden laufend etwa alle fünf Sekunden gesichert, bei Beginn und bestätigtem Ende sofort. Bei einem harten Absturz können die letzten Sekunden fehlen; ein offener Eintrag wird beim Neustart als unterbrochen abgeschlossen. Nur eine Instanz darf diesen Journalordner beschreiben; `writer.lock` schützt davor. Eine beschädigte Indexdatei wird nicht überschrieben. Ein nicht verfügbarer Speicher wird im Fenster angezeigt.

**Beim nächsten Update immer `data/` übernehmen**, damit auch dieses Journal erhalten bleibt. Vor Kopieren/Sichern den alten Server sauber beenden. `.env`, `certs/` und gegebenenfalls `services.json` wie bisher mitnehmen. Native Helfer und Python-Umgebung im neuen Ordner **auf dem Mac mini** neu einrichten; keine MacBook-Laufzeitumgebung mitkopieren. Die ZIP enthält weder echte Bilder noch dein Journal oder Zugangsdaten.

`npm run demo` liest keine private `.env`, nutzt ausschließlich die beiden vorhandenen synthetischen Zimmerillustrationen und speichert Beispielsitzungen getrennt unter `data/demo-presence/`. Die MacBook-Kamera und das MacBook-Mikrofon werden dabei nicht geöffnet.

## Zugriff

Die Journal-API und Bilder nutzen dieselben Host-/Origin-/LAN-/VPN-Grenzen wie die App; Bilder werden ohne Browser-Cache und nur aus registrierten Einträgen geliefert. Es gibt keinen öffentlich erreichbaren Archivordner und keinen neuen Kamera-Port. **Jeder Client, der deine App im erlaubten LAN/VPN erreichen darf, kann auch das Journal sehen.** Der bisher gewünschte Betrieb ohne zusätzlichen UI-Login bleibt bestehen. Keine Router-Portfreigabe ergänzen. Lokale Dateirechte sind keine Datenträgerverschlüsselung; für die vertraulichen Bilder gilt dein Schutz des Mac mini und seiner Backups.

## Kurzer Funktionstest dort

1. Neue Version nach [UPGRADE.md](UPGRADE.md) starten. Unter Devices das Journal öffnen: „Aufzeichnung läuft auf dem Mac mini“.
2. Vor beide Kameras treten; nach zwei Prüfungen erscheint ein laufender Eintrag mit 2/2 Bildern. Bei fehlendem Bild Kamera-/USB-Status prüfen.
3. Raum verlassen, beide Perspektiven leer lassen, zehn Sekunden warten. Der Eintrag erhält Ende und Dauer; die Lichtautomatik arbeitet wie bisher.
4. Erneut eintreten: neuer Eintrag. App sauber neu starten: bisherige Bilder und Einträge bleiben vorhanden.
5. Datum wählen; auch ein leerer Tag zeigt eine verständliche Meldung. Kamerafehler beenden keine Sitzung als sichere Abwesenheit.
