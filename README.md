# iDrac_management v0.6 · Home & Glass

Vollständige lokale Web-App für Dell PowerEdge R720 / iDRAC7 und Proxmox VE auf deinem Mac mini M1. Node.js >=22, keine npm-Laufzeitabhängigkeiten, keine Cloud. Bestehende `.env`, CA-Datei, Secrets und Service-Links bleiben kompatibel.

## Start und Update

1. Alten Server beenden. Neues ZIP in einen eigenen Projektordner entpacken.
2. Deine bisherige `.env`, CA-Datei und gegebenenfalls Secret-Dateien / `services.json` übernehmen. Relative Pfade beziehen sich auf den neuen Projektordner; absolute Pfade prüfen. `.env` und Secret-Dateien mit `chmod 600` schützen.
3. Wenn bereits ein `data/`-Ordner existiert, **ebenfalls übernehmen**, damit Energieverlauf und Tarife erhalten bleiben. Ein abweichender `ENERGY_DATA_DIR` muss weiterhin auf denselben privaten Speicher zeigen.
4. Im Projektordner `npm start`, dann `http://127.0.0.1:3100` öffnen. Browser nach einem Update neu laden. Kein `npm install` und kein Build erforderlich. VS Code Live Server ersetzt das Node-Backend nicht.

`npm run demo` öffnet eine vollständige Simulation ohne Hardwarezugriff und ohne Lesen deiner .env/Secrets. Der Demo-Energiebereich enthält sieben Tage ausdrücklich simulierte Beispieldaten mit einem Beispieltarif von 0,35 €/kWh. Diese Daten liegen ausschließlich unter `data/demo-energy`, getrennt von echten Daten unter `data/energy`.

## Vier Bereiche, ein schneller Einstieg

Nach dem einmaligen Logo-Startbildschirm öffnet sich **Home**. Der Start bereitet Konfiguration, Module und Darstellung vor; iDRAC und Proxmox müssen dafür keine Messwerte liefern. Der Home-Bildschirm selbst löst keine Geräte-Statusabfrage aus. Die automatische Energieaufzeichnung auf dem Mac läuft unabhängig weiter.

Die untere Leiste enthält auf Mac, iPad und Handy genau vier unveränderliche Kategorieschaltflächen:

| Kategorie | Funktionen |
| --- | --- |
| **Home** | Startmenü; Verknüpfungen zu Monitor, Aktivitäten und Einstellungen. Einstellungen enthalten Verbindungen, Darstellung, Hinweise, Sicherung, Diagnose und Service-Link-Hilfe. |
| **Server** | Übersicht mit Leistungswerten, Verbindungen und Gästen; Unterbereiche Hardware und Monitor mit allen bisherigen Sensoren, Power-Aktionen, Systemereignissen, Diagrammen und Exporten. |
| **Dienste** | VMs, Container, Filter, Favoriten, Listen-/Kachelansicht, Nodes, Storage, Gastdetails, Konfiguration, Snapshots, Konsole, Notizen und bestätigte Aktionen. |
| **Energie** | Dauerhafte Verbrauchs- und Kostenauswertung, Zeiträume, Messprotokoll, CSV/JSON und Tarifverwaltung. |

Ein Klick wechselt sofort in die Kategorie. Nur dort erscheinen bei Bedarf lokale Platzhalter oder eine verständliche Fehlermeldung mit Wiederholung. Bereits geladene Statusdaten werden geteilt und während einer Aktualisierung weiter angezeigt; doppelte Anfragen werden zusammengeführt. Die Leiste enthält keine Ladeanimation und es gibt keinen erneuten Vollbild-Ladescreen beim Wechseln. Direkte Gastlinks und Browser-Zurück/Vorwärts bleiben verfügbar. Verlässt du einen Gastlink vor Ende seiner Abfrage, öffnet die verspätete Antwort kein unerwünschtes Detailfenster.

Die vier separaten Glaskacheln sind an die Referenz angelehnt: 12 Pixel Abstand, kleinere Kachelradien und eine weich gerundete Außenfläche. Die bisherige Leistenhöhe von 76 Pixeln bleibt erhalten; der Geräte-Sicherheitsabstand wird zusätzlich berücksichtigt. Alle Funktionen bleiben über die neue Ordnung oder die Schnellsuche erreichbar.

## Energie: automatisch aufzeichnen und berechnen

Die neue Kategorie **Energie** zeigt Leistung in W und Energieverbrauch in **kWh**. Einmal deinen tatsächlichen Arbeitspreis unter Energie → Strompreis speichern eintragen. Danach erfolgen Berechnung, Protokollierung und Anzeige automatisch, gemeinsam für alle Bediengeräte.

Enthalten sind:

- Heute, letzte sieben Tage, Kalendermonat, Kalenderjahr, Gesamtzeitraum und frei gewählte Datumsbereiche.
- Verbrauch, tarifbezogene Kosten, mittlere Leistung und Zeit mit aktiven Gästen.
- Diagramme für kWh, Kosten oder mittlere Leistung; Stunden am heutigen Tag, Tagesbalken bei kurzen Zeiträumen, Monate bei Jahres-/Gesamtansicht. Diagramm mit Maus oder Pfeiltasten erkunden; genaue Zahlen stehen in der Verbrauchsliste.
- Dauerhafte Tagesliste mit Verbrauch, Kosten, Durchschnittsleistung und Messabdeckung. CSV mit Semikolon und deutschen Dezimalzahlen für Tabellenprogramme.
- Aufklappbares Messprotokoll mit Uhrzeit, Watt, berechnetem Intervall, kWh und aktiven Gästen; letzte 60 Messpunkte in der Website, bis zu 240 im API-Bericht.
- JSON-Export der gesamten gespeicherten Tagesauswertung, Tarife, Stundenwerte und letzten Messpunkte. Für eine vollständig wiederherstellbare Datensicherung den gesamten Datenordner sichern, nicht nur den Export.
- Aktivitätsgruppen „Gäste aktiv“, „Keine aktiven Gäste“ und „Aktivität unbekannt“. Gemeint ist jeweils der **Gesamtserververbrauch** während dieser Zeit, keine separat gemessene VM-Energie.

### Wann die Aufzeichnung läuft

Der **Node-Server auf dem Mac muss laufen**. Dann werden Geräte standardmäßig alle 30 Sekunden abgefragt, auch wenn kein Browser geöffnet ist. Zusätzliche Browserabfragen teilen sich den vorhandenen Status-Cache. Es werden keine parallelen Statuszyklen gestartet. Die Pause-Schaltfläche pausiert nur die Oberfläche und sperrt deren Steuerung; sie stoppt den Hintergrundsammler nicht.

Ein ausgeschalteter oder schlafender Mac, ein beendeter Node-Prozess oder ein nicht erreichbarer iDRAC unterbrechen die Messung. Der optionale LaunchAgent unter `scripts/` kann den Server nach der Benutzeranmeldung starten; Einrichtung siehe Betriebshinweise weiter unten. Die App installiert keinen Systemdienst selbst.

### Was genau gerechnet wird

Für zwei gültige Wattwerte P₁ und P₂ im Abstand Δt Sekunden:

`Energie in kWh = ((P₁ + P₂) / 2) × Δt / 3.600.000`

Nur benachbarte, gültige Messpunkte mit Abstand bis zum 2,5-Fachen des größeren eingestellten Abfrageintervalls werden verbunden. Fehlende Werte, längere Lücken, rückwärts laufende Zeit und der erste Messpunkt nach einem Neustart werden nicht hochgerechnet. Eine echte Null ist ein gültiger Messwert. Ein fehlender Sensor wird niemals als null Watt behandelt.

Ein ausdrücklich benannter Gesamtleistungssensor wie `Pwr Consumption` wird verwendet. Einzelne Netzteil-Eingangswerte, Leistungsgrenzen oder unklar benannte Watt-Sensoren werden nicht als Gesamtverbrauch ausgegeben. Wenn kein eindeutiger Sensor vorliegt, meldet die App eine Messlücke. Die Sensorquelle erscheint an der aktuellen Leistung.

Bei Tages-, Stunden- oder Tarifgrenzen wird das Intervall aufgeteilt. Voreinstellung ist `Europe/Berlin`, einschließlich 23-/25-Stunden-Tagen bei Zeitumstellungen. Doppelte Stunden behalten ihre verschiedenen UTC-Abstände. Die Messabdeckung zeigt erfasste Zeit im Verhältnis zum gewählten Zeitraum; Tage vor der ersten Installation können deshalb leer sein. Das ist keine Nullverbrauchsmessung.

Die Zuordnung zur Gastaktivität verwendet den zuletzt bekannten Gaststatus zwischen zwei Leistungsmessungen. Das ist eine zeitliche Zuordnung des Gesamtverbrauchs, keine verursachungsgerechte Verteilung auf einzelne VMs.

### Strompreis und Kosten

Im echten Betrieb ist zunächst **kein Preis gesetzt**. kWh werden trotzdem ab der ersten vollständigen Messung aufgezeichnet. Kosten entstehen in der Auswertung erst für Intervalle mit bekanntem Tarif. Ein neuer Preis gilt ab dem Speichern; vorhandene Kosten werden nicht rückwirkend umgeschrieben. Überquert ein Messintervall einen Tarifwechsel, wird es geteilt. Der Tarifverlauf steht unter dem Formular.

Fehlt für einen Teil des Zeitraums ein Tarif, sind die Kosten entsprechend unvollständig und gekennzeichnet. Keine Grundgebühr, Steuernachberechnung, Tageshochrechnung oder Schätzung fehlender Messzeiten. Im kurzen Monitor-Livefenster bleibt die Kostenschätzung mit dem aktuellen Preis verfügbar; historische tarifgenaue Werte stehen im Energiejournal.

IPMI-Sensorwerte und zeitliche Zwischenrechnung sind Näherungen. Für eine präzise Abrechnung einen geeigneten externen Stromzähler verwenden.

## Daten auf dem Mac

Standard: `data/energy/`, im Demo-Modus `data/demo-energy/`. Ordner sind für deinen Benutzer geschützt; Dateien werden mit Modus 600 geschrieben. Dieser Bereich wird nicht als Website ausgeliefert.

| Datei | Inhalt |
| --- | --- |
| `readings-YYYY-MM-DD.jsonl` | Angehängte Messpunkte und bereits berechnete Intervalle; Dateiname nach UTC-Datum. Standardmäßig 90 Tage aufbewahrt. |
| `totals.json` | Dauerhafte Tagesaggregate, Stundenwerte der letzten acht Tage und letzte Messpunkte. Checkpoint spätestens alle fünf Minuten bzw. beim sauberen Beenden. |
| `totals.json.bak` | Vorheriger gültiger Checkpoint. Bei defektem Hauptaggregat wird daraus und dem Journal wiederhergestellt. |
| `tariffs.json` | Gespeicherte Tarifänderungen mit Zeitpunkten. |
| `writer.lock` | Schutz gegen zwei schreibende Instanzen im selben Datenordner. |

Jeder Messpunkt wird vor dem Übernehmen in die Anzeige im Journal gespeichert und synchronisiert. Nach einem Neustart werden nach dem letzten Checkpoint geschriebene Journaleinträge nachgelesen. Ein unvollständiger letzter Eintrag nach einem Absturz wird mit Hinweis verworfen. Beschädigte Einträge in der Mitte oder nicht lesbare Aggregate werden nicht stillschweigend zurückgesetzt: Die Energieansicht meldet den Fehler, während andere App-Funktionen nutzbar bleiben.

Tagesaggregate werden dauerhaft behalten. Rohjournale werden nach der Aufbewahrungszeit bereinigt; die Tagesauswertung bleibt erhalten. Beim Update den Datenordner mitnehmen. Vor manuellen Dateiarbeiten oder einer vollständigen Sicherung den Server beenden. Eine Sperrdatei nur entfernen, wenn sicher keine App-Instanz mehr auf diesen Datenordner zugreift.

Optionale neue `.env`-Werte, alle mit funktionierenden Standardwerten:

```dotenv
ENERGY_POLL_SECONDS=30
ENERGY_TIMEZONE=Europe/Berlin
ENERGY_RETENTION_DAYS=90
ENERGY_DATA_DIR=
```

`ENERGY_POLL_SECONDS`: 5–300 Sekunden. `POLL_SECONDS` steuert weiterhin den Status-Cache und die Browseraktualisierung. Die Zeitzone beim Anlegen des Speichers wählen und für vorhandene Aggregate beibehalten. Zum Zeitzonenwechsel einen neuen, leeren Datenordner verwenden; bestehende historische Tagesgrenzen werden nicht still geändert. Der frei gewählte Zeitraum ist auf zehn Jahre begrenzt; der JSON-Export enthält alle gespeicherten Tage.

## Mehr Spielraum fürs Design

Unter Home → Einstellungen → **Dein Look** stehen die neutralen Glasnuancen Graphit, Silber und Platin zur Wahl. Oberfläche, Diagramme und Statusflächen bleiben konsequent schwarz-weiß. Lichtkanten und zeigerabhängige Reflexionen geben den Flächen Tiefe. „Sanft lebendig“ erlaubt ruhige Bewegungen in dekorativen Elementen; „Ruhig“ hält sie an. Die Kategorieschaltflächen bleiben immer ohne Ladeanimation. Reduzierte Bewegung/Transparenz und höherer Kontrast werden berücksichtigt. „Weniger Transparenz“ bleibt verfügbar. Alte Look-Einstellungen und Browser-Sicherungen lassen sich weiterverwenden und werden als entsprechende neutrale Glasnuance dargestellt.

Look, Favoriten, VM-Notizen und Oberflächeneinstellungen bleiben lokal in deinem Browser und können über die vorhandene Browser-Sicherung übertragen werden. Energiedaten und Strompreis liegen hingegen zentral auf dem Mac und sind auf allen Geräten gleich.

## Bestehende Funktionen und Einrichtung

Private Web-App für Dell PowerEdge R720 / iDRAC7 unter 10.0.10.150 und Proxmox VE unter https://10.0.10.100:8006. Der Node.js-Backendserver läuft auf dem Mac mini M1, die responsive Oberfläche im Browser auf Mac, iPad und Handy. Keine npm-Laufzeitabhängigkeiten, externen Fonts, CDN oder Cloud-Verbindung.

**Bereits eingerichtet? [UPGRADE.md](UPGRADE.md) beschreibt den Umstieg. Die alte .env ist vollständig kompatibel.**

## Schnellstart

1. ZIP entpacken und Projektordner in VS Code öffnen.
2. Node.js 22 oder neuer (vorzugsweise eine unterstützte LTS-Version) und ipmitool bereitstellen. Mit vorhandenem Homebrew: `brew install node ipmitool`.
3. Für eine Ersteinrichtung `.env.example` nach `.env` kopieren und `chmod 600 .env` ausführen. Bestehende .env stattdessen direkt übernehmen.
4. Lokal IDRAC_PASSWORD eintragen. IPMITOOL_PATH muss zum Ergebnis von `command -v ipmitool` passen; auf Apple Silicon meist `/opt/homebrew/bin/ipmitool`.
5. `npm start` ausführen. Kein `npm install` nötig.
6. http://127.0.0.1:3100 öffnen. Zum Beenden Ctrl+C.

Node.js wird benötigt; VS Code Live Server allein reicht nicht. Änderungen an .env benötigen einen Backend-Neustart. Alternativ `zsh scripts/start.command` oder die VS-Code-F5-Konfiguration verwenden. Das Startskript legt bei fehlender .env eine geschützte Vorlage an und beendet sich zur Konfiguration.

Zum gefahrlosen Ausprobieren: `npm run demo`. Die Demo liest keine .env und keine Secret-Dateien, bindet nur an Loopback und verwendet ausschließlich simulierte Geräte. Deutlicher Demo-Banner. Alternativ `zsh scripts/demo.command`. Mit `PORT=3101 npm run demo` einen anderen lokalen Port verwenden.

## Liquid Glass

Die schwarze Oberfläche hat schwebende Glas-Navigation, transparente Detail- und Bestätigungsdialoge, Lichtkanten und sanfte Übergänge. Messwerte bleiben auf dunklen Karten. Der Effekt ist eine CSS-Umsetzung, inspiriert von Liquid Glass; keine native Apple-Komponente.

Unter **Home → Einstellungen → Darstellung** kannst du zwischen Liquid Glass und Weniger Transparenz wählen. Die Wahl wird mit deinen Favoriten im selben Browserprofil gespeichert. Keine Synchronisierung zwischen Geräten. Reduzierte Bewegung/Transparenz und erhöhter Kontrast werden bei Browserunterstützung per CSS berücksichtigt. Ohne Hintergrundunschärfe-Unterstützung gibt es deckende Flächen. Die Glasflächen haben dunkle Unterlagen für gut lesbare Texte; schwächere Geräte können die deckende Darstellung verwenden.

## Enthaltene Funktionen

- iDRAC-Power-Status, Einschalten und ACPI-Soft-Shutdown; optionale harte Aktionen.
- Hardware-Sensoren, Temperaturen, Lüfter, Watt, diskrete Rohwerte, Controller-Infos und letzte 20 Systemereignisse.
- Proxmox-Nodes, CPU, RAM, Uptime, Load Average, Gäste und Storage.
- VM-/LXC-Karten mit Suche, Filtern, Sortierung und Favoriten.
- Detailfenster mit aktuellem Ressourcenstatus, CPU-Stundenverlauf, Netzwerkinfos, ausgewählter Konfiguration und vorhandenen Snapshots.
- Starten, Herunterfahren und Neustarten von Gästen mit Bestätigung und Proxmox-Auftragsstatus.
- Gastbezogene Web-Konsole in eigenem Proxmox-Tab und optionale Webdienst-Links.
- Lokales Audit-Protokoll und Diagnose-Download ohne Dashboard-Secrets oder CSRF-Token. Die Diagnose enthält lokale Netzwerk-/Hardwaredaten; vor dem Weitergeben prüfen.
- LAN-/VPN-Schutz, serverseitige Secrets, Demo, Web-App-Manifest/Icons und Mac-Startskripte.

Alle Funktionen aus 0.5 bleiben erhalten. Keine VM-Löschung, Migration, Snapshot-Wiederherstellung, Lüftermanipulation oder Firmware-Änderungen. Konfiguration und Snapshots sind lesend. Aus Gastkonfigurationen werden nur ausgewählte Felder übertragen: keine Cloud-Init-Passwörter, SSH-Schlüssel oder freien Startargumente.

## iDRAC-Aktionen

Echter Betrieb startet im Lesemodus. Für Einschalten und Soft-Shutdown nach erfolgreicher Verbindung `ACTIONS_ENABLED=true` setzen und neu starten. Harte Aktionen off/reset/cycle benötigen zusätzlich `ALLOW_HARD_POWER=true`. Sie können Datenverlust verursachen; standardmäßig gesperrt.

Soft-Shutdown sendet `chassis power soft`. Ob der Host und alle Proxmox-Gäste sauber stoppen, hängt von ACPI, Betriebssystem und Gastkonfiguration ab. Kein automatischer harter Fallback. Jede Aktion benötigt die Eingabe R720 oder der Gast-ID, gilt einmalig für 60 Sekunden und ist zielgebunden. Aktionen werden einzeln gesendet; mindestens 10 Sekunden Sperre. Angenommen bedeutet nicht abgeschlossen. Bei Timeout zunächst Gerätestatus prüfen und nicht blind erneut senden.

## Proxmox / Token-Rechte

Proxmox ist optional. Ohne Token bleibt iDRAC nutzbar. In Proxmox eine eigene Service-Identität und einen API-Token mit Privilege Separation anlegen. In .env eintragen:

```dotenv
PVE_URL=https://10.0.10.100:8006
PVE_TOKEN_ID=dashboard@pve!mac-mini
PVE_TOKEN_SECRET=
PVE_ACTIONS_ENABLED=false
```

Benutzer/Token sind Beispiele. Das tatsächliche Secret lokal eintragen; niemals im Browser oder in URL-Parametern speichern. Benutzer UND Token benötigen passende ACLs. PVEAuditor auf `/` mit Vererbung gewährt clusterweiten Lesezugriff. Bei engerem Bedarf Rechte auf Nodes, Gäste und Storage begrenzen. Für Gast-Power-Aktionen zusätzlich VM.PowerMgmt auf gewünschten `/vms/ID`-Pfaden vergeben und PVE_ACTIONS_ENABLED=true setzen. Keine pauschalen Administrator-Rechte erforderlich.

Leere Ressourcenlisten können fehlende Rechte bedeuten, auch wenn die Verbindung erfolgreich ist. Für VM-IP-Adressen QEMU Guest Agent im Gast installieren, in Proxmox aktivieren und die Informationsabfrage erlauben. Aktuelle PVE-Versionen verwenden dafür VM.GuestAgent.Audit; für ältere Versionen API Viewer prüfen. Fehlende Zusatzrechte blockieren nicht die Basisdetails; Warnungen werden angezeigt.

Die Web-Konsole öffnet direkt den ausgewählten Gast in Proxmox. Dein dort interaktiv angemeldeter Benutzer benötigt VM.Console auf dem Gast. API-Tokens ersetzen diesen Login nicht. Bei Bedarf zuerst direkt auf Proxmox anmelden, dann die Konsole erneut öffnen. Bestehende PVEAuditor-Rechte beibehalten.

## Proxmox-Zertifikat

TLS-Prüfung ist standardmäßig aktiv. Die öffentliche Proxmox-CA über einen vertrauenswürdigen SSH-/SCP-Zugang vom Host nach `certs/pve-root-ca.pem` kopieren. Quelle auf Proxmox: `/etc/pve/pve-root-ca.pem`. Keine privaten Schlüssel kopieren.

```dotenv
PVE_CA_FILE=certs/pve-root-ca.pem
PVE_TLS_INSECURE=false
```

Das Serverzertifikat muss außerdem zur Ziel-IP passen (IP-SAN). Eine CA-Datei allein behebt keinen Namensfehler. PVE_TLS_INSECURE=true ist eine sichtbare LAN-Kompatibilitätsausnahme: verschlüsselt, aber ohne Identitätsprüfung. Besser Zertifikat/CA korrigieren. Keine globale NODE_TLS_REJECT_UNAUTHORIZED=0-Einstellung verwenden.

PVE_CA_FILE richtet nicht automatisch Browser-Vertrauen ein. Der direkte Proxmox-Konsolentab benötigt ein im Browser/OS vertrauenswürdiges Zertifikat oder die vertrauenswürdig importierte Proxmox-CA. Die App umgeht keine Browserwarnungen.

## iPad, Handy und VPN

Dem Mac eine feste IP/DHCP-Reservierung geben. Beispiel 10.0.10.20 durch seine tatsächliche Adresse ersetzen:

```dotenv
BIND_HOST=0.0.0.0
ALLOWED_HOSTS=localhost:3100,127.0.0.1:3100,10.0.10.20:3100
ALLOWED_CIDRS=127.0.0.1/32,10.0.10.0/24
```

Backend neu starten und http://10.0.10.20:3100 auf dem Bediengerät öffnen. Der Mac muss eingeschaltet bleiben; dessen Ruhezustand bei Bedarf passend konfigurieren. Für VPN die tatsächlichen privaten IPv4-VPN-Clientbereiche und den Zielhost mit Port freigeben; VPN-ACLs auf vertrauenswürdige Geräte begrenzen. Remote-IPv6 wird abgewiesen, IPv4-mapped IPv6 unterstützt.

Safari → Teilen → Zum Home-Bildschirm bietet eine App-Verknüpfung. Installationsmöglichkeiten hängen vom Browser ab; automatisch angebotene PWA-Installation benötigt HTTPS oder localhost/Loopback. Manifest und Icons sind enthalten. Keine Offline-Steuerung und kein Service Worker.

## Service-Links

Optional services.example.json nach services.json kopieren, Beispiel-IPs und IDs auf deine tatsächlichen Dienste ändern und `SERVICES_FILE=services.json` ergänzen. Backend neu starten. Jeder Eintrag enthält vmid, label und url; node und type sind optional. Nur private IPv4-HTTP(S)-Ziele ohne URL-Zugangsdaten, Query oder Fragment. Der Server ruft die Links nicht ab; sie werden im Browser geöffnet. Das Bediengerät muss diese Dienste erreichen können. Im Demo-Modus werden Links nicht verbunden.

## Sicherheitsmodell

Kein zusätzlicher UI-Login: Jeder zugelassene LAN-/VPN-Teilnehmer kann lesen und bei gesetzten Flags steuern. Netzgrenzen sind deshalb entscheidend. CIDR, Host-/Origin-Prüfung und CSRF schützen nicht gegen einen bereits zugelassenen böswilligen Teilnehmer. Keine Router-Portfreigabe ins Internet.

- Exakte Host-Allowlist; keine Wildcards oder CORS. Forwarded-Header werden nicht vertraut.
- Schreibzugriffe benötigen gleichen Origin, JSON, CSRF-Header und einmalige Bestätigung. Größen-/Zeitlimits und 180 Requests/Minute pro IP.
- Feste Befehlsliste. ipmitool wird ohne Shell gestartet; Passwort nur in Kindprozess-Umgebung mit -E, nicht in Prozessargumenten. Den Mac-Account schützen: gleicher OS-Benutzer/root kann Prozesse auslesen.
- .env und separate Secret-Dateien benötigen chmod 600. IDRAC_PASSWORD_FILE und PVE_TOKEN_SECRET_FILE haben Vorrang; sie enthalten nur das jeweilige Secret. Relative Pfade beziehen sich auf den Projektordner. Prozess-Umgebungsvariablen überschreiben .env-Werte.
- .env verwendet KEY=value mit optionalen äußeren Anführungszeichen; keine Variablenexpansion, Inline-Kommentare oder Escape-Verarbeitung.
- Nur fest freigegebene öffentliche Dateien werden ausgeliefert; keine .env, Serverdateien, services.json oder Logs.
- CSP, Frame-Sperre, nosniff und bereinigte Fehler. Im Browser werden nur die beschriebenen lokalen Einstellungen, Favoriten und Notizen gespeichert, keine Dashboard-Zugangsdaten.
- Audit in logs/audit.jsonl, chmod 600, Rotation bei ca. 1 MB mit einer Vorversion. Enthält Zeit, IP, Ziel und Ergebnis, keine Dashboard-Secrets. Intent wird vor dem Befehl gespeichert; bei Audit-Schreibfehler wird dieser nicht gesendet. Kein manipulationssicheres Mehrbenutzer-Audit.

Der eingebaute Server verwendet HTTP. Zugangsdaten zu iDRAC/Proxmox bleiben serverseitig, aber LAN-HTTP-Dashboarddaten und Steuerung sind unverschlüsselt. Für nicht vertrauenswürdiges WLAN VPN oder korrekt eingerichtetes HTTPS-Frontend verwenden. Bei Reverse-Proxy Backend an Loopback halten und Clientzugriff am Proxy mit Firewall/VPN-ACLs begrenzen. Der Server sieht den Proxy als Client; die CIDR-Prüfung unterscheidet dort keine externen Teilnehmer mehr. Original-Host/Origin konsistent weiterreichen und dessen host:port ausdrücklich freigeben.

## Betrieb und Fehlersuche

Statusabfragen werden zusammengeführt und für POLL_SECONDS (Standard 15 s) gecacht; Aktualisieren liefert den Backend-Snapshot. IPMI-Abfragen laufen innerhalb eines Statuszyklus nacheinander. COMMAND_TIMEOUT_MS gilt pro Befehl (Standard 15 s); der Browser wartet bis zu vier Befehls-Timeouts plus 10 s. Hintergrund-Tabs pausieren ihre eigenen Abfragen. Der Node-Server fragt den Gerätestatus unabhängig davon standardmäßig alle 30 Sekunden ab und zeichnet Energie auf. Home und Einstellungen pollen keine Gerätestatusdaten. In statusabhängigen Kategorien werden vorhandene Werte zunächst sofort angezeigt und bei Bedarf aktualisiert. Bei Verbindungsfehlern erscheinen letzte Werte als veraltet und Steuerbuttons werden gesperrt. Die Energieansicht lädt ihren eigenen Bericht unabhängig vom Gerätestatus.

- ipmitool nicht gefunden: IPMITOOL_PATH und Homebrew-Pfad prüfen.
- IPMI-Fehler: Benutzerrechte, Passwort, IPMI-over-LAN und UDP 623 prüfen.
- Proxmox 401/403 oder leere Listen: Benutzer- UND Token-ACLs sowie Ablaufdatum prüfen.
- TLS-Fehler: CA-Pfad und IP-SAN prüfen.
- Handy erreicht Seite nicht: Mac-IP, Bind-Adresse, Firewall und erlaubte Netze/Hosts prüfen.
- Port belegt: andere Instanz beenden oder PORT und Host-Port-Allowlist ändern.
- Sicherheits-Token ungültig: Seite nach Backend-Neustart neu laden.

Optionaler Benutzer-LaunchAgent: scripts/launchagent.example.plist enthält nur eine Vorlage. Absolute Node-/Projektpfade einsetzen, nach ~/Library/LaunchAgents/local.idrac-management.plist kopieren und mit launchctl bootstrap gui/$(id -u) den Dienst laden. Vor dem Umstieg alte Instanz stoppen, bei Pfadwechsel plist aktualisieren und Dienst neu laden. Keine automatische Installation, kein root-Daemon. Start nach Benutzeranmeldung.

## Validierung

`npm test` führt simulierte Tests ohne echte Geräte oder Zugangsdaten aus. `npm run check` prüft JavaScript-Syntax. Details und Prüfgrenzen stehen in VALIDATION.md. .vscode enthält F5-Startkonfigurationen; scripts enthält Startskripte und Dienstvorlage.

Quellen: [Proxmox Benutzer/Token](https://github.com/proxmox/pve-docs/blob/master/pveum.adoc), [Proxmox Zertifikate](https://github.com/proxmox/pve-docs/blob/master/certificate-management.adoc), [API Viewer](https://pve.proxmox.com/pve-docs/api-viewer/index.html), [WebKit Hintergrundfilter](https://webkit.org/blog/3632/introducing-backdrop-filters/).
