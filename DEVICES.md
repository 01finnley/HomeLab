# Devices · Dein Raum v0.15

Im Observatorium **Devices** wählen oder direkt `/live?chapter=devices&presentation=observatory` öffnen. Die neue fünfte Beobachtungskategorie ergänzt den bisherigen Kosmos; die vier Hauptkategorien der Management-App bleiben unverändert.

## Fehlerkorrektur v0.13.1 / Update von v0.13

Die WiZ-Kette lehnte RGB-Befehle aus v0.13 ab, weil dabei zusätzlich `temp=0` und ein unnötiger Szenenparameter gesendet wurden. RGB und Helligkeit werden jetzt ausschließlich mit ihren gültigen Parametern gesendet. WiZ-Ein/Aus bleibt erhalten.

Die Tapo meldet TPAP; der bisherige python-kasa-Helfer konnte dieses Protokoll nicht erkennen. Das war kein Nachweis eines falschen Passworts. Der Helfer wurde durch einen TPAP-fähigen Adapter ersetzt. **Auch bei bereits bestehender `.venv-tapo` einmal im aktualisierten Projekt `npm run devices:setup` ausführen**, danach `npm start` und den Browser vollständig neu laden. `TAPO_PYTHON=.venv-tapo/bin/python` und deine übrigen .env-Werte bleiben gültig. Ohne erneute Einrichtung meldet die alte Umgebung, dass der Tapo-Helfer eingerichtet werden muss.

Farbe, Helligkeit und Weißtemperatur wurden mit dieser Version an deinen echten Lampen geprüft und anschließend die Ausgangswerte wiederhergestellt. Zugangsdaten sind ausschließlich im Arbeitsspeicher des Testprozesses verwendet worden und fehlen im ZIP.

## Deine Geräte

| Licht | Anbindung | Darstellung | Bedienung in dieser Version |
| --- | --- | --- | --- |
| WiZ Lichterkette · 10.0.10.19 | Lokales WiZ-UDP | Entlang der modellierten Fußleisten; alternativ Lichtorbit | Ein/Aus, RGB-Farbe, Helligkeit |
| Philips Hue · Wolkendecke | Laut deiner Angabe nur Bluetooth, keine Bridge | Neutrale schwebende Wolkenschicht | Sichtbar, Status/Farbe unbekannt; keine Bluetooth-Steuerung implementiert |
| Tapo L530 · 10.0.10.39 | Lokales KLAP/TPAP mit deinen Tapo-Zugangsdaten | Zentrale Pendellampe; alternativ räumlicher Lichtkern | Ein/Aus, RGB-Farbe, Helligkeit, Weißtemperatur |

Standardmäßig zeigt **Zimmer** ein räumliches Modell nach deinen Fotos mit geschätzten Proportionen. Perspektive, Draufsicht, ausblendbare Wolkendecke und Raumfokus sind in **ROOM.md** beschrieben. Die bisherige abstrakte Lichtinstallation bleibt unter **Kosmos** verfügbar. Bewegung, Lichtpartikel und die Stärke des gezeichneten Glühens sind eine Inszenierung. Farben und Helligkeitswerte folgen den Geräteangaben. Diese Werte sind keine physikalische Messung und nicht farbverbindlich. Ein Gerät, das ausgeschaltet, nicht verbunden oder länger als 30 Sekunden unbestätigt ist, erzeugt keinen als aktuell dargestellten farbigen Lichtschein.

Bei WiZ- oder Tapo-Effekten ist keine verlässliche einzelne aktuelle Farbe verfügbar: Die App benennt den Effekt und zeigt das Objekt neutral. Sie erfindet keinen Verlauf für einzelne LEDs. Die gefundene WiZ-Kette meldet RGB, keine native Weißtemperatur; dafür werden nur die passenden Regler angezeigt. Die tatsächlichen LED-Zonen einer mehrfarbigen Kette werden nicht einzeln ausgelesen.

## WiZ starten

Die bekannten IPs sind voreingestellt. Vorhandene `.env` bleibt kompatibel. Ohne zusätzliche Variablen kann die Devices-Seite WiZ bereits lesend abfragen. Für Lichtaktionen ergänzen:

```dotenv
DEVICES_ENABLED=true
DEVICES_ACTIONS_ENABLED=true
WIZ_HOST=10.0.10.19
TAPO_HOST=10.0.10.39
```

Server neu starten und Browser vollständig neu laden. Eine feste DHCP-Zuweisung im Router hält die Adressen stabil. Mac und Geräte müssen sich über das LAN erreichen können. Die Geräteabfragen sind unabhängig davon, ob dein R720/Proxmox läuft.

Die App verwendet WiZ `getPilot`/`setPilot` auf UDP 38899 direkt zur konfigurierten Adresse; sie durchsucht nicht das gesamte LAN und ändert keine WiZ-Sicherheitseinstellungen. Die normale lokale UDP-Integration muss vom Gerät zugelassen werden. Der neuere WiZ-Modus mit ausschließlich verifizierten/signierten lokalen Steuerungen wird hier nicht implementiert. Die App versucht bei einer Ablehnung keine Umgehung. Hilfe zur lokalen Kommunikation: [WiZ](https://faq.wizconnected.com/hc/en/7-wiz-v2/faq/548-secure-or-disable-local-network-communication/).

## Tapo einmalig einrichten

Nur für Tapo ist ein optionaler Python-Helfer nötig. Node.js und alle bisherigen Funktionen behalten ihre bisherigen Voraussetzungen. Benötigt wird **Python 3.11 oder neuer**, auf dem Mac mini M1 vorzugsweise eine native Apple-Silicon-Installation.

Im Projektordner ausführen:

```sh
npm run devices:setup
```

Alternativ `scripts/devices-setup.command` öffnen. Das Skript legt eine eigene `.venv-tapo` an und installiert die in `scripts/tapo-requirements.txt` festgehaltenen Pakete von PyPI. Es verändert keine globale Python-Installation und installiert keine Hintergrunddienste. Die neue Anbindung verwendet `tapo==0.12.0` und `tzdata==2026.5` mit fertigen Binärpaketen für Apple Silicon und Intel. Es werden keine Compiler oder unversionierten Git-Quellen benötigt. Ohne passendes Binärpaket stoppt die Einrichtung. Ein Fehler stoppt die Einrichtung mit Hinweis, ohne den übrigen Node-Server zu verändern.

Falls eine bestimmte Python-Installation verwendet werden soll:

```sh
PYTHON_BIN=/opt/homebrew/bin/python3 npm run devices:setup
```

Danach **nur lokal** in der geschützten `.env` ergänzen:

```dotenv
TAPO_USERNAME=DEINE_TP_LINK_EMAIL
TAPO_PASSWORD=DEIN_TAPO_PASSWORT
DEVICES_ACTIONS_ENABLED=true
```

Das sind die Anmeldedaten des Tapo-/TP-Link-Kontos, mit dem die Lampe eingerichtet ist. Nicht im Browser, in Screenshots oder im Chat eingeben. Leerzeichen oder Sonderzeichen bei Bedarf in passende Anführungszeichen setzen. Ein einzelner Apostroph innerhalb eines mit doppelten Anführungszeichen eingeschlossenen Werts bleibt beispielsweise erhalten. Die `.env` muss weiterhin Dateimodus 600 haben.

Alternativ `TAPO_USERNAME_FILE` und `TAPO_PASSWORD_FILE` auf geschützte Textdateien mit Modus 600 setzen. Die Anmeldedaten werden ausschließlich im Backend verwendet. Der lokale Python-Prozess erhält sie über stdin, nicht über Befehlsargumente; Rohantworten und Bibliotheksfehler werden weder an den Browser noch ins Aktionsprotokoll gegeben. Die Steuerung läuft direkt zur konfigurierten lokalen Geräte-IP. Die Lampe selbst kann weiterhin ihre Hersteller-Cloud benutzen.

Der Interpreter wird standardmäßig unter `.venv-tapo/bin/python` gesucht; optional `TAPO_PYTHON` in `.env` setzen. Deine L530E(EU) meldet TPAP. Die neue Anbindung unterstützt TPAP und KLAP, ohne dafür die Drittanbieter-Kompatibilität umzuschalten. Bei „Anmeldung abgelehnt“ Konto, Kennwort und IP prüfen; bei einer Anmeldesperre fünf Minuten warten. Fehler bei Konto-/Gerätebestätigung werden separat benannt. Nach Authentifizierungsfehlern wird frühestens nach fünf Minuten erneut angemeldet. Nach Korrekturen in der .env den Node-Server neu starten. Sehr alte reine AES-Firmware ist mit diesem Adapter nicht unterstützt. Quellen: [Tapo-Client und unterstützte Modelle](https://github.com/mihai-dinculescu/tapo), [TPAP-Unterstützung](https://github.com/mihai-dinculescu/tapo/releases).

## Bedienung

- Links ein Licht auswählen oder sein räumliches Objekt anklicken. Die Regler gehören immer zum ausgewählten Gerät.
- **Ein/Aus** wirkt direkt auf dieses eine Licht. Das sind reversible Lichtaktionen; die vorhandenen Bestätigungen für Server-/VM-Aktionen bleiben unverändert.
- Eine reine Helligkeitsänderung verwendet **Helligkeit anwenden** und erhält den bisherigen Farb-/Weißmodus. Die Farbauswahl und Farbpunkte sind zunächst ein Entwurf. Erst **Farbe & Helligkeit anwenden** sendet den Befehl. Helligkeit allein wird ebenfalls mit dieser Schaltfläche angewendet.
- Bei Tapo wendet **Weißlicht anwenden** den gewählten Weißton und die Helligkeit an.
- Vor Farb-/Helligkeitsänderungen muss das Licht eingeschaltet sein. Ein Farbklick schaltet ein ausgeschaltetes Gerät nicht unerwartet ein.
- Nach einer Aktion liest die Integration den Gerätestatus erneut aus. Ohne Bestätigung erscheint ein Fehler/Unklar-Hinweis; Schreibbefehle werden nicht automatisch wiederholt. Eine verlorene WiZ-Leseantwort wird einmal begrenzt erneut angefragt.
- Abfragen laufen ungefähr alle zehn Sekunden nach Abschluss des letzten Abrufs, solange die Devices-Seite sichtbar ist. Bei Fehlern verwendet der Browser Rückzug/Backoff. Der Geräte-Backendcache beträgt zehn Sekunden; nach Schreibaktionen wird er gezielt aktualisiert.
- Beim Öffnen einer anderen Kategorie oder Verbergen des Tabs stoppen die browserseitigen Lichtabfragen. Der bestehende Energie-Monitor bleibt davon unabhängig.
- Ziehen dreht den Raum, Scrollen zoomt; Bewegung lässt sich wie bisher pausieren. Reduzierte Bewegung wird berücksichtigt. Das gesamte System braucht keinen R720, um die Smart-Home-Lichter anzuzeigen.

## Grenzen und Schutz

Ohne `DEVICES_ACTIONS_ENABLED=true` bleibt die Anbindung lesend. Ohne Tapo-Zugangsdaten oder Helfer wird Tapo als „Einrichtung fehlt“ angezeigt; WiZ und alle übrigen Funktionen bleiben nutzbar. Hue Bluetooth ist bewusst ein sichtbares, nicht verbundenes Objekt. Ein Bluetooth- oder Bridge-Adapter wäre ein separates späteres Update; diese Version spricht Hue nicht an.

Schreibzugriffe verlangen den vorhandenen Host-/LAN-/Origin-/CSRF-Schutz und ein korrektes JSON-Schema. Es gibt keine vom Browser frei wählbaren Ziel-IPs, Ports, Shell-Befehle oder URLs. Nur die konfigurierten privaten IPv4-Adressen werden verwendet. Je Gerät verhindern eine Sperre und kurze Abkühlzeit doppelte Befehle; Zustände müssen vorher aktuell bestätigt sein. Ein Intent wird vor dem Schreiben ins vorhandene Aktionsprotokoll geschrieben; kann es nicht geschrieben werden, erfolgt kein Lichtbefehl.

Wie in der bisherigen App gibt es keinen zusätzlichen UI-Login. Alle zugelassenen LAN-/VPN-Nutzer, die deine laufende App erreichen, können bei aktivierter Lichtsteuerung diese Lichter bedienen. Standard-Bindung bleibt localhost. Die App gehört weiterhin ausschließlich in dein vertrauenswürdiges LAN/VPN.

Es werden keine Leistungswerte der Lampen erfunden oder dem R720-Energiejournal zugerechnet. Passwort, E-Mail und Tapo-Sessiondaten sind nicht Teil von `/api/devices`, Diagnoseexport oder Aktionsprotokoll.

## Update und Demo

`.env`, CA, Secret-Dateien, `services.json` und den bisherigen `data/`-Ordner übernehmen wie in `UPGRADE.md`. Ein neues Projektverzeichnis braucht für Tapo einmalig erneut `npm run devices:setup`, weil Python-Umgebungen nicht portabel zwischen Ordnern kopiert werden sollten. Keine Zugangsdaten oder Python-Umgebung sind im ZIP enthalten.

`npm run demo` funktioniert weiterhin ohne Python oder echte Geräte. WiZ und Tapo sind dann ausdrücklich simuliert und steuerbar; Hue bleibt entsprechend deiner Installation ein Bluetooth-Platzhalter. Der Demomodus liest keine `.env` oder Tapo-Secret-Dateien und benutzt keine echten Lichttransporte.

## Personenpräsenz

Die optionale Automatik läuft auf dem Mac mini im Backend. Sie verwendet dieselben lokalen Lichtadapter, Statusprüfungen und Schreibsperren wie die manuellen Bedienelemente. Eine manuelle Änderung in dieser App pausiert sie. Einrichtung und Betriebsgrenzen: [CAMERA.md](CAMERA.md).
