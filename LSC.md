# LSC Smart Connect · sechs Panels · v0.23

Die sechs 12 × 12 cm großen Panels sind anhand deines Fotos als flache Reihe **vor der Soundbar auf dem Lowboard unter der Leinwand** modelliert. Geräteansicht, Raumkino und Showmodus kennen das Gerät. Ohne bestätigte lokale Verbindung bleibt seine Farbe unbekannt; im Demo-Modus ist sie ausdrücklich simuliert.

**Stand 05.11.2026:** Die vom MacBook aus geprüften Adressen 10.0.10.5, 10.0.10.40 und 10.0.10.36 antworteten nicht auf Tuya-TCP-Port 6668. Auch bei der begrenzten passiven Erkennung wurde dort kein Tuya-Gerät bestätigt. Es wurden deshalb keine Panel-Lichtbefehle gesendet. Das beweist keine grundsätzliche Inkompatibilität: Ziel-IP, Erreichbarkeit oder lokale API können abweichen. `80.171.154.39` ist eine öffentliche Adresse und wird von der lokalen Integration abgewiesen.

## VirtualID und Local Key

Die VirtualID ist bei Tuya-Geräten normalerweise die benötigte **Device ID**. Zusätzlich ist der gerätespezifische **Local Key** erforderlich. Er wird zur Verschlüsselung verwendet und lässt sich nicht aus der IP oder VirtualID berechnen. Er gehört nur in eine lokale geschützte Datei, niemals in Chat, Browserfelder oder eine veröffentlichte ZIP.

1. Im Router die tatsächliche lokale Panel-IP finden. Namen/VirtualID vergleichen; bei Bedarf die Panels kurz vom Strom nehmen und prüfen, welcher Eintrag verschwindet. Eine DHCP-Reservierung vermeidet spätere IP-Wechsel.
2. Local Key über ein eigenes, mit dem verwendeten App-Konto verknüpftes Tuya-Entwicklerprojekt oder eine bereits vorhandene lokale Tuya-Einrichtung ermitteln. Die offizielle TinyTuya-Anleitung beschreibt den Wizard: [Setup und Local Keys](https://github.com/jasonacox/tinytuya#setup-wizard---getting-local-keys).
3. Falls die LSC-App sich im Tuya-Projekt nicht verknüpfen lässt, kann das Gerät gegebenenfalls in Smart Life/Tuya Smart gekoppelt werden. Das ist ein manueller Konten-/Gerätewechsel; nicht automatisch durchgeführt. **Reset oder erneutes Koppeln kann den Local Key ändern.** Keine Zugangsdaten an die Web-App weiterreichen.

Auf dem **Mac mini**, im neuen Projektordner:

```sh
npm run lsc:setup
npm run lsc:discover
```

`lsc:setup` installiert TinyTuya 1.20.0 in eine eigene `.venv-lsc/`. Keine Kamera oder Lampe wird dabei geöffnet/geschaltet. `lsc:discover` prüft standardmäßig ausschließlich die drei oben genannten IPs lesend. Andere konkrete private IPs können übergeben werden: `npm run lsc:discover -- 10.0.10.42`. Ein offener Port allein ist keine Geräteidentifikation. Der einfache Scanner erkennt Klartext-/55AA-Broadcasts; für vollständige Tuya-Erkennung nach der Einrichtung bei Bedarf `.venv-lsc/bin/python -m tinytuya scan` verwenden. Dabei können lokale Geräteinformationen angezeigt werden; nicht ungeschwärzt teilen.

## Local Key mit dem eigenen Tuya-Projekt ermitteln

Auf [Tuya IoT](https://iot.tuya.com/) ein eigenes Smart-Home-Cloud-Projekt im zum App-Konto passenden Rechenzentrum erstellen. Dort unter den verknüpften App-Konten den angebotenen QR-Code mit der unterstützten App scannen. Die genaue Oberfläche kann sich ändern; die TinyTuya-Anleitung oben beschreibt die erforderlichen Projekt-/API-Freigaben. Wenn die LSC-App dort nicht unterstützt wird, ist zunächst eine kompatible Konten-/App-Kopplung nötig. Die VirtualID alleine kann diesen Schritt nicht ersetzen.

Im Terminal auf dem Mac mini, im Projektordner:

```sh
umask 077
.venv-lsc/bin/python -m tinytuya wizard
```

Der Wizard fragt nach den **API-Daten deines eigenen Projekts**, Region und Device ID. Diese Daten ausschließlich lokal eingeben. In den ermittelten Geräten die Panels anhand ihrer ID zuordnen und deren `key` in die geschützte Schlüsseldatei übernehmen. Die erzeugten Dateien `devices.json`, `tinytuya.json`, `tuya-raw.json` und `snapshot.json` können Geheimnisse enthalten; sie sind vom Projekt ausgeschlossen und gehören nicht in die Update-ZIP. Mit dem privaten umask werden neue Wizard-Dateien geschützt angelegt. Danach braucht die laufende Web-App nur die lokale Geräte-ID und den Local Key, keine Cloud-API-Zugangsdaten.

## Lokale Konfiguration

In der bisherigen `.env` ergänzen; die tatsächliche lokale IP, VirtualID und Datei verwenden:

```dotenv
LSC_ENABLED=true
LSC_HOST=10.0.10.42
LSC_DEVICE_ID=DEINE_VIRTUALID
LSC_LOCAL_KEY_FILE=secrets/lsc-local-key.txt
LSC_VERSION=3.3
LSC_PYTHON=.venv-lsc/bin/python
```

Der Beispielhost ist **kein erkanntes Gerät**. Die Schlüsseldatei enthält ausschließlich den genau 16 Byte langen Local Key, mit Dateimodus 600. Alternativ ist `LSC_LOCAL_KEY` in der geschützten `.env` möglich. Falls beides gesetzt ist, hat die Datei Vorrang. `LSC_VERSION` muss zur ermittelten Version passen: 3.3, 3.4 oder 3.5. Keine Protokollversion per Schreibbefehl erraten.

```sh
npm run lsc:check
```

Dieser Befehl liest nur den Status. Er darf keinen neuen Farbwechsel auslösen. Erst nach erfolgreicher Ausgabe App neu starten und unter **Devices → LSC Smart Panels** zunächst eine normale Farbe prüfen. Die App verwendet den bestehenden Schalter `DEVICES_ACTIONS_ENABLED` für Lichtaktionen.

## Unterstütztes Profil und Leinwandmodus

Vor einem Schreibbefehl muss der echte Status das standardisierte Tuya-RGB-Profil bestätigen: Power 20, Modus 21 und HSV-Farbe 24 als 12-stelliger Hexwert. Unbekannte Profile werden abgewiesen. Dieses konkrete Panel-Modell wurde hier noch nicht authentifiziert oder hardwareseitig gesteuert. Falls der Status „kein unterstütztes RGB-Profil“ meldet, ist eine gerätespezifische Zuordnung nötig; nicht blind andere Datenpunkte beschreiben.

Bei bestätigter Verbindung unter `/ambilight` **LSC-Panels dazunehmen** auswählen und speichern. Das obere Bild bestimmt die WiZ-Kette; das untere Bild liefert den Panel-Farbakzent. Beide Zonen haben eine eigene Farbauswahl, Helligkeit und Glättung. Fällt ein Ziel aus, arbeitet das andere weiter und die Verbindung wird erneut versucht. Eine manuelle Bedienung eines der synchronisierten Ziele beendet den gemeinsamen Modus.

**Eine globale Farbe für die gesamte Panelgruppe** wird unterstützt. Die einzelnen sechs Quadrate und proprietäre Farbverläufe werden nicht als separat steuerbar ausgegeben. Ein dynamischer Geräteeffekt ohne einzelne gemeldete RGB-Farbe bleibt in der Raumdarstellung neutral. Nur bestätigte Farbwerte werden als Livefarbe gezeigt. Beim Ausschalten wird der zuvor gelesene Zustand einschließlich der bekannten Szene bestmöglich wiederhergestellt; ein Fehler bleibt sichtbar.

Der dauerhafte lokale Helfer erhält Schlüssel ausschließlich über stdin. Er benutzt keine Tuya-Cloud zur laufenden Steuerung. Keine öffentlichen IPs, keine zusätzlichen offenen Steuerports und keine Schlüssel im Browser. Vorhandene Tapo-/WiZ-/Hue-Funktionen bleiben unabhängig.

Grundlagen: [TinyTuya](https://github.com/jasonacox/tinytuya), [API](https://github.com/jasonacox/tinytuya/blob/master/API.md), [Action: sechs 12-cm-Panels](https://www.action.com/nl-nl/p/3216802/lsc-smart-connect-slimme-ledpanelen/).
