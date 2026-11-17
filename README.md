# iDrac_management_v0.3 · Liquid Glass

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

Unter **Verbindungen → Darstellung** kannst du zwischen Liquid Glass und Weniger Transparenz wählen. Die Wahl wird mit deinen Favoriten im selben Browserprofil gespeichert. Keine Synchronisierung zwischen Geräten. Reduzierte Bewegung/Transparenz und erhöhter Kontrast werden bei Browserunterstützung per CSS berücksichtigt. Ohne Hintergrundunschärfe-Unterstützung gibt es deckende Flächen. Unschärfe ist auf Navigation und Dialoge begrenzt.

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

Alle Funktionen aus 0.2 bleiben erhalten. Keine VM-Löschung, Migration, Snapshot-Wiederherstellung, Lüftermanipulation oder Firmware-Änderungen. Konfiguration und Snapshots sind lesend. Aus Gastkonfigurationen werden nur ausgewählte Felder übertragen: keine Cloud-Init-Passwörter, SSH-Schlüssel oder freien Startargumente.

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
- CSP, Frame-Sperre, nosniff und bereinigte Fehler. Im Browser werden nur Favoriten/Darstellung gespeichert, keine Zugangsdaten.
- Audit in logs/audit.jsonl, chmod 600, Rotation bei ca. 1 MB mit einer Vorversion. Enthält Zeit, IP, Ziel und Ergebnis, keine Dashboard-Secrets. Intent wird vor dem Befehl gespeichert; bei Audit-Schreibfehler wird dieser nicht gesendet. Kein manipulationssicheres Mehrbenutzer-Audit.

Der eingebaute Server verwendet HTTP. Zugangsdaten zu iDRAC/Proxmox bleiben serverseitig, aber LAN-HTTP-Dashboarddaten und Steuerung sind unverschlüsselt. Für nicht vertrauenswürdiges WLAN VPN oder korrekt eingerichtetes HTTPS-Frontend verwenden. Bei Reverse-Proxy Backend an Loopback halten und Clientzugriff am Proxy mit Firewall/VPN-ACLs begrenzen. Der Server sieht den Proxy als Client; die CIDR-Prüfung unterscheidet dort keine externen Teilnehmer mehr. Original-Host/Origin konsistent weiterreichen und dessen host:port ausdrücklich freigeben.

## Betrieb und Fehlersuche

Statusabfragen werden zusammengeführt und für POLL_SECONDS (Standard 15 s) gecacht; Aktualisieren liefert den Backend-Snapshot. IPMI-Abfragen laufen innerhalb eines Statuszyklus nacheinander. COMMAND_TIMEOUT_MS gilt pro Befehl (Standard 15 s); der Browser wartet bis zu vier Befehls-Timeouts plus 10 s. Hintergrund-Tabs pausieren Polling. Bei Verbindungsfehlern erscheinen letzte Werte als veraltet und Steuerbuttons werden gesperrt.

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
