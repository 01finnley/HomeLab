# iDrac_management_v0.2

Ein privater Kontrollraum für deinen **Dell PowerEdge R720 mit iDRAC7 (10.0.10.150)** und **Proxmox VE (https://10.0.10.100:8006)**. Node.js läuft auf deinem Mac mini M1; Desktop, iPad und Smartphone verwenden dieselbe responsive Browser-Oberfläche. Ohne externe Fonts, CDN, Telemetrie, Cloud oder npm-Laufzeitabhängigkeiten.

**Dieses Projekt benötigt den Node.js-Backendserver. VS Code Live Server allein reicht nicht.** Die Hardware-Zugänge und Proxmox-Zugangsdaten gehören ausschließlich auf den Mac. Die ZIP enthält keine echten Zugangsdaten und keine `.env`.

## Neu in 0.2 und schneller Umstieg

**Bereits eingerichtet? Lies zuerst [UPGRADE.md](UPGRADE.md).** Deine gesicherte `.env` und `pve-root-ca.pem` können unverändert weiterverwendet werden; relative Dateipfade im neuen Projektordner wiederherstellen. Die ältere Version bleibt als separater Ordner nutzbar.

- Schwarze, reduzierte Oberfläche mit großer Touch-Bedienung und Navigation am unteren Rand auf Handy/iPad.
- Klickbare VM-/Container-Karten mit Detailfenster: Live-Status, Ressourcen, CPU-Stundenverlauf, Netzwerk, ausgewählte Konfiguration und vorhandene Snapshots.
- Suche nach Name/ID/Node, Status-/Typfilter, Sortierung und lokal gespeicherte Favoriten.
- Gastbezogene Web-Konsole in eigenem Proxmox-Tab; Proxmox-Anmeldung und `VM.Console` erforderlich. API-Tokens können keine interaktive Konsole freigeben.
- Optionale Direktlinks zu Gast-Webdiensten über `services.json`.
- Diagnose-Download als JSON ohne Dashboard-Zugangsdaten oder CSRF-Token. Er enthält lokale IPs, Ressourcennamen und Hardwarewerte; vor dem Weitergeben prüfen.
- Web-App-Manifest und App-Icons. Auf iPhone/iPad über „Zum Home-Bildschirm“ verwenden; auf unterstützten Desktop-Browsern als Web-App öffnen. Für automatisch angebotene PWA-Installation ist HTTPS oder localhost/Loopback erforderlich. HTTP im LAN kann je nach Browser nur eine Verknüpfung anbieten. Keine Offline-Steuerung und kein Service Worker. [Browser-Voraussetzungen](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)

Alle bisherigen Funktionen bleiben: iDRAC on/soft/off/reset/cycle mit Opt-ins, Sensoren, Controller-Infos, SEL, Proxmox-Nodes/Gäste/Storage, Gaststart/-shutdown/-reboot, Auftragsstatus, Audit, Demo, CIDR/Host/Origin/CSRF-Schutz und Mac-Startskripte.

Zusatzdaten werden unabhängig abgefragt. Fehlende Rechte für Snapshots, Verlauf oder Guest Agent blockieren die Basisdetails nicht; Warnungen erscheinen im Detailfenster. Veraltete Detailwerte sperren die dortigen Aktionsbuttons. Konfiguration und Snapshots sind lesend; kein Löschen, Wiederherstellen oder Bearbeiten hinzugefügt. Freie Kommandozeilen, Cloud-Init-Passwörter und SSH-Schlüssel werden nicht aus Gastkonfigurationen an den Browser weitergegeben.

Quellen für Konsolenverhalten: [Proxmox API-Tokens](https://github.com/proxmox/pve-docs/blob/master/pveum.adoc), [Proxmox Konsolen-URL](https://github.com/proxmox/pve-manager/blob/master/www/manager6/Utils.js).

## Schnellstart auf dem Mac mini M1

1. ZIP entpacken; den Ordner `iDrac_management_v0.2` in VS Code öffnen.
2. Node.js **22 oder neuer, vorzugsweise eine unterstützte LTS-Version**, und `ipmitool` installieren. Mit vorhandenem [Homebrew](https://brew.sh/):

   ```sh
   brew install node ipmitool
   node --version
   command -v ipmitool
   ```

   Homebrew auf Apple Silicon verwendet normalerweise `/opt/homebrew/bin`. Ohne Homebrew kannst du Node.js von [nodejs.org](https://nodejs.org/en/download) installieren; ipmitool separat über Homebrew bereitstellen.

3. Im VS-Code-Terminal im Projektordner:

   ```sh
   cp .env.example .env
   chmod 600 .env
   ```

4. `.env` in VS Code öffnen. `IDRAC_PASSWORD` eintragen und `IPMITOOL_PATH` auf den oben gefundenen Pfad setzen. `IDRAC_USER=root` ist vorbelegt; du kannst eine dedizierte iDRAC-Identität mit passenden Rechten verwenden. Das bereits geprüfte `lanplus`-Verfahren wird genutzt.
5. Starten:

   ```sh
   npm start
   ```

6. [http://127.0.0.1:3100](http://127.0.0.1:3100) im Browser öffnen. Zum Stoppen im Terminal **Ctrl+C**.

**Kein `npm install` nötig.** Änderungen an `.env` erfordern einen Neustart. Bereits vorhandene Prozess-Umgebungsvariablen haben Vorrang vor `.env`. `.env`-Werte verwenden `KEY=value`; bei Sonderzeichen sind einfache oder doppelte äußere Anführungszeichen möglich. Keine Variablenexpansion, keine Escape-Sequenzen und keine Inline-Kommentare. `#`, `$` und `!` bleiben innerhalb des Werts unverändert. Keine Zugangsdaten in Terminalbefehle oder Chat kopieren.

Alternative: `scripts/start.command` doppelklicken. Beim ersten Start wird eine geschützte `.env` angelegt, wenn sie fehlt; danach Zugangsdaten eintragen und das Skript erneut starten. Falls macOS den Doppelklick nicht erlaubt, im Terminal `zsh scripts/start.command` verwenden. VS Code bietet zwei F5-Konfigurationen: „Dashboard starten“ und „Demo ohne Hardware“.

## Oberfläche sofort ausprobieren

```sh
npm run demo
```

Dann dieselbe URL öffnen. Die Demo bindet ausschließlich an Loopback, liest weder `.env` noch Secret-Dateien und instanziiert keine echten Hardware-Anbindungen. Simulierte Werte, ein deutlich sichtbarer Demo-Banner und simulierte Aktionen ermöglichen einen Test ohne Gerätezugriff. Alternativ `zsh scripts/demo.command`. Demo und echter Betrieb können nicht gleichzeitig auf demselben Port laufen. Mit `PORT=3101 npm run demo` einen zweiten lokalen Port verwenden.

## iDRAC-Steuerung freigeben

Die echte Anwendung startet **im Lesemodus**. Nach erfolgreicher Statusabfrage in `.env`:

```dotenv
ACTIONS_ENABLED=true
```

Danach neu starten. Verfügbar sind Einschalten und **ACPI Soft-Shutdown**. „Herunterfahren“ sendet `chassis power soft`. Das Host-Betriebssystem muss ACPI korrekt behandeln; das Dashboard garantiert weder dessen Shutdown noch das Herunterfahren aller Gäste. Proxmox-Shutdown-Reihenfolge und Gast-Agenten auf dem Host konfigurieren. Es gibt **keinen automatischen harten Fallback**.

Hard Reset, Power Cycle und hartes Ausschalten sind zusätzlich hinter `ALLOW_HARD_POWER=true` gesperrt. Sie unterbrechen Host und laufende Gäste abrupt; nur bewusst aktivieren. Jede Aktion benötigt eine einmalige Bestätigung mit Eingabe `R720`, gültig für 60 Sekunden. Befehle werden einzeln ausgeführt; danach gilt mindestens 10 Sekunden Sperrzeit. „Angenommen“ bedeutet, dass der Befehl übermittelt wurde; den tatsächlichen Zustand in den folgenden Abfragen prüfen. Bei Timeout kann eine Aktion trotzdem angekommen sein. Erst Status prüfen, nicht blind erneut ausführen.

Sensoren: Temperatur, Lüfter, Watt und andere von iDRAC bereitgestellte Werte. Unbekannte/fehlende Sensoren werden nicht erfunden. Nicht-OK-Sensoren erscheinen auffällig. Außerdem Controller-Informationen und die letzten 20 System-Event-Log-Zeilen. Netzteilstatus lässt sich anhand der Sensordaten beurteilen; diskrete IPMI-Bitmasken werden als Rohwerte gezeigt. Der Wattwert ist ein Momentanwert, kein kWh-Zähler. Keine manuelle Lüftersteuerung oder Firmware-/BIOS-Änderungen in v0.2.

## Proxmox verbinden

Proxmox ist optional. Ohne Token bleibt iDRAC nutzbar; der Proxmox-Bereich zeigt eine verständliche Fehlermeldung. Benötigt wird eine Proxmox-Version mit API-Tokens (PVE 6.2+); die verwendeten Endpunkte sind aus der REST-API. Für aktuelle unterstützte PVE-Versionen vorgesehen; echte Kompatibilität auf deinem Host testen.

1. In der Proxmox-Oberfläche unter **Datacenter → Permissions → Users** eine eigene Service-Identität erstellen, z. B. `dashboard@pve`.
2. Unter **API Tokens** einen Token für diese Identität anlegen, z. B. `mac-mini`. **Privilege Separation aktiviert lassen** und sinnvoll befristen.
3. Der Benutzer und der Token brauchen passende ACLs. Für einen einfachen Lesemodus kann beiden `PVEAuditor` auf `/` mit Vererbung zugewiesen werden. Das gewährt clusterweiten Lesezugriff; für kleinere Sichtbarkeit ACLs auf gezielte Nodes, VM- und Storage-Pfade begrenzen.
4. Für die drei angebotenen Gast-Aktionen zusätzlich eine eigene Rolle mit **VM.PowerMgmt** auf den gewünschten `/vms/<VMID>`-Pfaden vergeben, wiederum für Benutzer und Token. Leserechte `VM.Audit` müssen ebenfalls vorhanden sein. Für Nodes/Ressourcen gelten u. a. `Sys.Audit`, für Storage `Datastore.Audit`; die genaue Prüfung steht in der API-Dokumentation. Nicht pauschal Administrator-Rechte vergeben.
5. Den einmal angezeigten Token-Secret ausschließlich in `.env` eintragen:

   ```dotenv
   PVE_URL=https://10.0.10.100:8006
   PVE_TOKEN_ID=dashboard@pve!mac-mini
   PVE_TOKEN_SECRET=
   PVE_ACTIONS_ENABLED=false
   ```

   `PVE_TOKEN_SECRET` muss lokal mit deinem Secret ausgefüllt werden. Benutzer-/Token-Bezeichnungen sind Beispiele, kein enthaltenes Konto. Der Token wird serverseitig als `Authorization: PVEAPIToken=USER@REALM!TOKENID=SECRET` über HTTPS übertragen. Kein Browser-Ticket, kein Root-Passwort und keine Zugangsdaten im Browser nötig.
6. TLS-Zertifikat einrichten (nächster Abschnitt), Backend neu starten und Werte prüfen.
7. Für Gast-Aktionen `PVE_ACTIONS_ENABLED=true` setzen und neu starten. Bestätigung verlangt die numerische VM-/Container-ID.

Der Proxmox-Tab zeigt Nodes, CPU, RAM, Uptime, Load Average, VMs/LXCs, Auslastung und Storage. Der CPU-Verlauf ist auf 60 Backend-Messpunkte begrenzt, entsteht bei aktiven Statusabfragen und wird nicht dauerhaft gespeichert. Im Überblick ist CPU über die logischen Kerne der Nodes gewichtet; RAM wird summiert. Gast-CPU-Werte werden so dargestellt, wie sie die Proxmox-Ressourcen-API liefert.

**Starten, herunterfahren und neustarten** sind für VMs und Container implementiert. Proxmox-Auftrags-ID und Abschlussstatus werden angezeigt. Kein Gast-Löschen, keine Migration und kein Proxmox-Host-Shutdown. Die Web-Konsole öffnet sich separat mit ihrem eigenen Proxmox-Login. Der Token kann keine interaktive VM-Konsole ersetzen.

Ein unzureichend berechtigter Token kann HTTP 403 oder eine **leere/teilweise Ressourcenliste** verursachen; eine erfolgreiche Verbindung bedeutet nicht vollständige Sichtbarkeit. Bei aktivierter Privilege Separation zählen die gemeinsamen Rechte von Benutzer **und** Token.

## Proxmox TLS / eigenes Zertifikat

Zertifikatsprüfung ist standardmäßig **aktiv**. Für die Proxmox-Cluster-CA die öffentliche CA-Datei `/etc/pve/pve-root-ca.pem` vom Host über einen vertrauenswürdigen Weg auf den Mac kopieren. Das ist ein öffentliches Zertifikat; niemals private Schlüssel kopieren. In `.env`:

```dotenv
PVE_CA_FILE=certs/pve-root-ca.pem
PVE_TLS_INSECURE=false
```

Das Serverzertifikat muss auch die IP `10.0.10.100` in seinen Subject Alternative Names enthalten. Eine CA-Datei behebt keinen Namensfehler. v0.2 verwendet bewusst private IPv4-Zieladressen; bei fehlender IP-SAN ein passendes Serverzertifikat auf Proxmox konfigurieren. `PVE_TLS_INSECURE=true` ist eine ausdrücklich sichtbare Ausnahme für ein selbstsigniertes Zertifikat im isolierten LAN: verschlüsselt, aber **ohne Identitätsprüfung** und deshalb anfällig für MITM. Besser CA und IP-SAN korrigieren. Diese Einstellung betrifft ausschließlich den Proxmox-Client, nicht die gesamte Node.js-TLS-Verifikation.

Quellen: [Proxmox-Benutzer-/Token-Dokumentation](https://github.com/proxmox/pve-docs/blob/master/pveum.adoc), [Proxmox REST API](https://pve.proxmox.com/wiki/Proxmox_VE_API), [API Viewer](https://pve.proxmox.com/pve-docs/api-viewer/index.html), [Dell iDRAC7-Handbuch](https://www.dell.com/support/manuals/en-us/integrated-dell-remote-access-cntrllr-7-v1.50.50/idrac7ug1.50.50-v1/interfaces-and-protocols-to-access-idrac7?guid=guid-d3ac26ac-c4d8-44be-b252-d14c2430a95c&lang=en-us).

## Auf iPad und Handy verwenden

Am besten dem Mac mini eine feste IP/DHCP-Reservierung geben. Beispiel **10.0.10.20** – unbedingt durch die tatsächliche IP deines Mac ersetzen. In `.env`:

```dotenv
BIND_HOST=0.0.0.0
ALLOWED_HOSTS=localhost:3100,127.0.0.1:3100,10.0.10.20:3100
ALLOWED_CIDRS=127.0.0.1/32,10.0.10.0/24
```

Backend neu starten. Am iPad/Handy im selben freigegebenen Netzwerk **http://10.0.10.20:3100** öffnen. Safari → Teilen → Zum Home-Bildschirm ist als Verknüpfung möglich; das Backend muss weiterhin laufen. Ein Manifest mit App-Icons ist enthalten; kein Offlinebetrieb/Service Worker.

Optional einen lokalen Mac-Hostnamen mit Port ausdrücklich in `ALLOWED_HOSTS` ergänzen. Es gibt keine Wildcards. `ALLOWED_CIDRS` prüft die tatsächliche TCP-Quelladresse, keine gefälschten Forwarded-Header. IPv4 und IPv4-mapped IPv6 werden unterstützt; reines entferntes IPv6 wird bewusst abgewiesen. Das Backend bindet per IPv4.

Für VPN-Zugriff den tatsächlichen **privaten IPv4-VPN-Clientbereich** ergänzen, z. B. `100.64.0.0/10` für ein entsprechend konfiguriertes Mesh-VPN, und den Mac-Zielhost mit Port freigeben. VPN-ACLs auf deine Geräte begrenzen. Bei VPN-NAT zählt die am Mac sichtbare Quelladresse. Zugriff aus nicht privaten Netzen wird durch die Konfiguration ausgeschlossen. Ein Router-Portforwarding ist nicht erforderlich und darf nicht eingerichtet werden.

## Sicherheitsmodell ohne zusätzlichen UI-Login

Jeder Browser in einem freigegebenen Netz kann lesen und – bei eingeschalteten Flags – steuern. CIDR, Host-/Origin-Prüfung und Bestätigungen sind **kein Benutzer-Login** und schützen nicht gegen einen böswilligen bereits zugelassenen Teilnehmer. Verwende ein vertrauenswürdiges Management-LAN, Firewall und VPN-ACLs. Ein LAN-Teilnehmer kann den CSRF-Token selbst abfragen; der Token schützt gegen fremde Websites, nicht gegen autorisierte Netzteilnehmer.

- Standardbindung nur an `127.0.0.1`, echte Aktionen standardmäßig gesperrt.
- Explizite Host-Allowlist als Schutz gegen DNS-Rebinding; Origin-/Fetch-Metadata-Prüfung; kein CORS.
- Schreibzugriffe brauchen JSON, gleichen Origin, CSRF-Header, einmalige zielgebundene Bestätigung und exakte Bestätigungsphrase.
- Feste Aktions-Allowlist; keine freien Shell-Befehle, keine Remote-URLs oder Proxyfunktion.
- `execFile` ohne Shell; iDRAC-Passwort nur in der Kindprozess-Umgebung über `-E`, nicht in Prozessargumenten. Prozesse desselben OS-Benutzers bzw. root können Umgebungsdaten trotzdem lesen: den Mac-Account schützen.
- `.env` und separate Secret-Dateien müssen Modus `600` haben. Anwendung verweigert sonst den Start. Verzeichnisrechte und FileVault ebenfalls sinnvoll. Alle Zugangsdaten werden beim Start in Arbeitsspeicher geladen.
- Optional `IDRAC_PASSWORD_FILE` und `PVE_TOKEN_SECRET_FILE` verwenden; sie haben Vorrang vor den Werten in `.env`. Die Dateien enthalten ausschließlich das jeweilige Secret, keine `KEY=value`-Zeilen. Pfade relativ zum Projekt oder absolut; `chmod 600`.
- Die Anwendung liefert ausschließlich fest freigegebene öffentliche Assets aus; `.env`, README, Logs und Servercode werden nicht ausgeliefert. API-Fehler enthalten keine rohen Befehlsausgaben/Secrets.
- CSP, Frame-Sperre, `nosniff`, nur Favoriten im Browser-LocalStorage. Statuswerte werden für HTML escaped. Requests haben Größen- und Zeitlimits; max. 180 Requests/Minute pro IP.
- Audit unter `logs/audit.jsonl`, Modus `600`, enthält IP, Ziel, Aktion, Zeit und Ergebnis, keine Secrets. Bei etwa 1 MB wird nach `.1` rotiert (eine Vorversion). Log ist eine Diagnosehilfe und weder manipulationssicher noch personenbezogen. Intent wird vor dem Gerätebefehl gespeichert; bei Audit-Schreibfehler wird dieser nicht gesendet.

Der integrierte Webserver verwendet **HTTP**. Zugangsdaten zu iDRAC/Proxmox werden nie über diese Browserverbindung übertragen; Dashboard-Daten, CSRF-Token und Steuerung sind im LAN-HTTP jedoch unverschlüsselt. Für untrusted WLAN stets VPN oder ein korrekt konfiguriertes HTTPS-Frontend verwenden. Auch das VPN muss auf deinem Bediengerät terminieren, damit der Weg zum Mac geschützt ist.

Für HTTPS-Reverse-Proxy: Backend ausschließlich an Loopback halten; Proxyzugriff mit Firewall/VPN-ACLs beschränken. Proxy muss den freigegebenen ursprünglichen Host und Origin konsistent erhalten. Das Dashboard akzeptiert beide `http://host` und `https://host`; Host-Port-Kombination, z. B. `dashboard.local:443`, explizit freigeben. Der Node-Server ignoriert Forwarded-Header und sieht den Proxy als Client: die CIDR-Prüfung kann hinter einem lokalen Proxy keine externen Client-IPs mehr unterscheiden. Daher ist die Zugriffsgrenze am Proxy entscheidend. Keine öffentliche Veröffentlichung oder Cloud-Proxy-Konfiguration mitliefern.

## Betrieb auf dem Mac mini

Terminal offen lassen, bis du einen eigenen Dienst eingerichtet hast. Der Mac muss eingeschaltet und erreichbar bleiben. In macOS unter Energieeinstellungen verhindern, dass der Mac bei ausgeschaltetem Display automatisch schläft, falls dauerhafte Erreichbarkeit gewünscht ist. Das Dashboard weckt den Mac selbst nicht auf.

Für optionalen Autostart liegt `scripts/launchagent.example.plist` bei. Erst im Texteditor den absoluten Node-Pfad (`command -v node`) und absoluten Projektpfad eintragen; alle `REPLACE_...`-Platzhalter ersetzen. Keine Secrets in die plist. Dann nach `~/Library/LaunchAgents/local.idrac-management.plist` kopieren. Im Terminal:

```sh
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/local.idrac-management.plist
launchctl kickstart gui/$(id -u)/local.idrac-management
```

Nur als Benutzer-LaunchAgent, kein root-Daemon. Startet nach Benutzeranmeldung. Manuelle Instanz zuvor mit Ctrl+C stoppen. Zum Entfernen zuerst:

```sh
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/local.idrac-management.plist
```

Danach die kopierte plist entfernen. Anweisungen gelten für die manuelle Einrichtung durch dich; die ZIP installiert keinen Dienst und verändert keine Systemeinstellungen.

## Fehler schnell einordnen

| Meldung / Symptom | Prüfen |
| --- | --- |
| `.env muss ... chmod 600` | `chmod 600 .env`; Secret-Dateien ebenfalls schützen. |
| `ipmitool nicht gefunden` | `command -v ipmitool`, `IPMITOOL_PATH`; Apple Silicon meist `/opt/homebrew/bin/ipmitool`. |
| IPMI fehlgeschlagen | `10.0.10.150`, IPMI-over-LAN aktiviert, Netzwerk/VLAN, UDP 623, Benutzerrechte, Passwort. Nutze den bereits geprüften interaktiven Aufruf mit `-a`; kein Passwort in Argumenten. |
| iDRAC-Status da, Sensoren fehlen | Firmware/Rechte und Timeout; jede Zusatzabfrage kann unabhängig ausfallen, Warnung wird angezeigt. |
| Proxmox nicht erreichbar | Host läuft? TCP 8006 erreichbar? VPN/VLAN-Routing? |
| TLS-Fehler | CA-Datei und IP-SAN; keine globale `NODE_TLS_REJECT_UNAUTHORIZED=0` setzen. |
| HTTP 401 / 403 | Token-ID/Secret, Ablaufdatum, Benutzer aktiviert; Benutzer- UND Token-ACLs. |
| Leere Gäste/Storage | Leserechte und ACL-Sichtbarkeit prüfen; Filter auf „Alle“. |
| Handy erreicht die Seite nicht | Mac-IP, `BIND_HOST`, Mac-Firewall, gleiche Netze/VPN, `ALLOWED_CIDRS`. |
| Host nicht freigegeben | Den exakt geöffneten Host **mit Port** in `ALLOWED_HOSTS` ergänzen, neu starten. |
| Bestätigung ungültig | 60 Sekunden abgelaufen, Backend neu gestartet oder falsche Phrase; Seite/Dialog neu öffnen. |
| 10-Sekunden-Sperre | Kurz warten und neue Bestätigung starten. |
| Aktion angenommen, aber Zustand gleich | Geräte brauchen Zeit; Statusabfragen bis zur nächsten Cache-Erneuerung warten. Bei Timeout zuerst Ziel direkt prüfen. |
| Port belegt | Andere Instanz beenden oder PORT sowie Host-Port-Allowlist ändern. |
| Power off und Proxmox offline | Normal: iDRAC bleibt über Standby-Strom erreichbar, Proxmox erst nach Hoststart. |

Statusabfragen werden zusammengeführt und für `POLL_SECONDS` (Standard 15 s) gecacht. „Aktualisieren“ holt den aktuellen Backend-Snapshot, um den alten iDRAC7 nicht durch parallele Sitzungen zu überlasten. Während langer IPMI-Abfragen können mehrere Timeouts nacheinander entstehen; eine komplette Hardwareabfrage kann bis zu vier Mal `COMMAND_TIMEOUT_MS` dauern. Der Browser-Timeout wird aus vier Befehls-Timeouts plus 10 s Reserve abgeleitet (Standard 70 s). Default pro Befehl 15 s. Angezeigte Backend-Zeit bezeichnet den Snapshot-Zeitpunkt, nicht den exakten Messzeitpunkt aller Sensoren. Bei Hintergrund-Tabs pausiert Browser-Polling. Bei Backend-Ausfall bleiben letzte Werte als **veraltet** markiert und Buttons gesperrt.

## Validierung und Projektstruktur

```sh
npm test
npm run check
```

Tests verwenden temporäre Ordner, Fake-ipmitool und simulierte API-Responses. Kein Test kontaktiert reale Geräte, kein Test benötigt deine Zugangsdaten. Node.js 22+ nötig. Die Integrationsprüfungen öffnen temporäre Loopback-Ports.

```text
iDrac_management_v0.2/
  .env.example              # Konfiguration ohne Secrets
  .vscode/                  # F5-Start und Testtask
  public/                   # HTML, CSS, Browser-JavaScript, SVG
  server/                   # Node-HTTP-Server, Guards, IPMI/Proxmox-Adapter
  scripts/                  # macOS-Startskripte, optionale Dienstvorlage
  test/                     # Sicherheit und simulierte Integration
  README.md
  VALIDATION.md
  package.json
```

Keine Kompilierung, keine Assets aus Drittanbieter-Netzen. ZIP entpacken und direkt im Editor bearbeiten. Version 0.2 deckt Hardware-Steuerung, Gast-Details und Gast-Power-Aktionen ab; es ist kein vollständiger Ersatz für iDRAC/Proxmox und keine Mehrbenutzer-Verwaltung.

## Web-Konsole und Browser-Zertifikat

`PVE_CA_FILE` schützt die Verbindung des Node.js-Backends zu Proxmox. Sie richtet **nicht** automatisch das Vertrauen in Safari/Chrome ein. Wenn der direkte Proxmox-Tab eine Zertifikatswarnung zeigt, die Proxmox-CA über einen vertrauenswürdigen Weg im Browser/OS installieren oder ein passend vertrauenswürdiges Proxmox-Zertifikat einrichten. Die App umgeht keine Browserwarnungen.

Gast-Links (`#guest/pve/qemu/100`) können als Lesezeichen gespeichert werden. Der Gast muss mit dem Token sichtbar sein. Favoriten werden nur in diesem Browserprofil gespeichert und nicht mit anderen Geräten synchronisiert.
