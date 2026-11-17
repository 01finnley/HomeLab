## Ergänzung v0.11 · Ordneräste und Editor

In der normalen Datei-Atlasansicht öffnet ein Klick auf einen Ordner einen weich animierten, verbundenen Ast. Die Linien folgen den echten übergeordneten Ordnern. Alle erfassten Nachfahren bleiben enthalten; Breadcrumbs und „Alle Dateien anzeigen“ führen zurück. Der automatische Galaxie-Modus behält seine Sternwolke. Über „Datei / Ordner im Editor öffnen“ geht es in einen eigenen Tab. Dieser benötigt eine getrennte EDITOR_ROOT-Freigabe; ein Metadatenmanifest gibt keinen Zugriff auf VM-Dateiinhalte. Einrichtung: [EDITOR.md](EDITOR.md).

# OBSERVER v0.10 · Deep Space Observatory

## Direkt starten

Backend wie bisher mit `npm start` starten, dann `http://127.0.0.1:3100/live` öffnen. Dein PORT gilt weiterhin. `npm run live` oder `scripts/live.command` öffnet diese Adresse im Standardbrowser des Mac. Den Tab auf den Zimmermonitor ziehen, Vollbild aktivieren und **AUTO EXPEDITION** einschalten. Für die vollständig simulierte Vorschau: `npm run demo`. Sie liest keine .env und greift auf keine Hardware oder privaten Dateien zu.

Die Haupt-App mit allen bisherigen Funktionen bleibt unter `/`. OBSERVER ist ausschließlich lesend. Du brauchst keine weiteren npm-Pakete und keinen Build.

## Vier Kapitel

| Kapitel | Darstellung und Daten |
| --- | --- |
| Kosmos | R720, Proxmox-Nodes und Gäste als Galaxien; CPU, RAM, Leistung, Temperatur und Energiejournal |
| Netzwerk | Eingangs-/Ausgangsraten, Stundenverlauf, Spitzen, Volumen und Veränderung; gerichtete visuelle Lichtströme; optionale Protokollsterne |
| Workloads | Näher an Nodes und aktiven Gästen, CPU-Rangfolge und Inspektor mit RRD-Raten |
| Datei-Atlas | Ordner als Galaxien, Dateien als Datensterne, Größen und Änderungszeiten, Suche und mehrstufiger Zoom |

Die Expedition wechselt bei aktivierter Bewegung alle 55 Sekunden (langsam) bzw. 36 Sekunden (lebendig) das Kapitel und setzt innerhalb eines Kapitels neue Kameraziele. Im Datei-Kapitel betritt sie bei vorhandenem Inventar auch einen Ordner. Ein manueller Kapitelwechsel, Fokus, Ziehen oder Zoomen schaltet die Expedition aus. **A** oder AUTO EXPEDITION startet sie wieder. Während Dialoge offen sind, wird kein Kapitel gewechselt.

- **1–4:** Kapitel, **←/→:** Ressource, **Leertaste:** Bewegung, **H:** Anzeigen/Kino, **F:** Vollbild, **Esc:** Dialog schließen.
- Beschriftete Sterne anklicken oder „Ressource wählen“ benutzen. Mausziehen dreht, das Mausrad zoomt.
- Ordner im Inspektor über **Orbit betreten** öffnen; über Pfadleiste oder **Eine Ebene zurück** zurückgehen. Eine Datei wird fokussiert und ihre Metadaten erscheinen rechts. Es gibt absichtlich keine Funktion zum Lesen oder Ändern von Dateiinhalten.
- Oben **⌁** öffnet die vollständige Analyse, auch auf dem Handy. Einstellungen enthalten JSON-Export, Qualität, Palette, Szene und optionales Bildschirm-Wachhalten. JSON-Exporte können interne Namen, IP-Adressen und relative Dateipfade enthalten.

## Welche Netzwerkdaten kommen direkt aus Proxmox?

OBSERVER liest `/cluster/resources` sowie `/nodes/<node>/rrddata` und `/nodes/<node>/<qemu|lxc>/<vmid>/rrddata?timeframe=hour&cf=AVERAGE`. Dafür benötigt der vorhandene Benutzer bzw. das getrennt berechtigte API-Token lesende **Sys.Audit**-Rechte auf den Nodes und **VM.Audit** auf den Gästen. Sind diese bereits vorhanden, ist keine Änderung nötig. Keine Konsole, kein Root-Passwort und keine zusätzlichen Aktionsrechte erforderlich. Bestehende Token-/CA-Konfiguration bleibt unverändert.

`netin` und `netout` in diesen RRD-Reihen sind **Bytes pro Sekunde**, typischerweise einminütige Mittelwerte. Sie sind keine kumulativen Zähler und keine Einzelpakete. Die API wird separat etwa alle 60 Sekunden abgefragt und ihre Ergebnisse werden zusammengeführt/gecacht; höchstens drei PVE-Abfragen laufen gleichzeitig. Jede RRD-Abfrage ist auf höchstens acht Sekunden begrenzt. Die Auswahl umfasst maximal vier aktive Nodes und 20 laufende Gäste. Begrenzungen und nicht verfügbare Ressourcen werden angezeigt. Die Geräte-/Energieabfrage wartet nicht auf diese zusätzliche Analyse.

Die große RX/TX-Anzeige aggregiert ausschließlich die ausgewählten Nodes an passenden Zeitpunkten. Gastwerte werden separat angezeigt und niemals dazuaddiert. Host-Traffic beinhaltet auch LAN-/Cluster-Verkehr und ist **kein reiner Internet-Zähler**. Eine clusterweite Addition kann Verkehr zwischen Nodes auf beiden Seiten enthalten. Es wird keine Verbindungsgeschwindigkeit angenommen; deshalb gibt es keinen erfundenen „Link-Auslastung“-Prozentwert.

Die erfassten Stundenmengen entstehen durch Integration benachbarter gültiger RRD-Mittelwerte. Fehlende Werte und Lücken über 90 Sekunden werden nicht überbrückt. Die Minutenabdeckung ist sichtbar. Das sind Schätzmengen aus Mittelwerten, keine abrechnungsgeeigneten Zähler. Spitzen und Veränderung (letzte fünf gegen vorherige bis zu 15 Messpunkte) sind eine einfache beschreibende Auswertung, keine Angriffserkennung. RRD ist verzögert; der Zeitpunkt der angezeigten Rate steht dabei. Eine Rate gilt nach fünf Minuten ohne neuen gültigen Punkt nicht mehr als aktuell. Ein nicht erreichbares/veraltetes Backend blendet aktuelle Raten früher aus. Bei bestätigtem „Server aus“ erscheinen keine aktiven Raten, die Stundenhistorie bleibt erhalten.

Offizielle Grundlagen: [Proxmox Node Summary](https://github.com/proxmox/pve-manager/blob/master/www/manager6/node/Summary.js), [Guest Summary](https://github.com/proxmox/pve-manager/blob/master/www/manager6/panel/GuestSummary.js), [pvestatd: physische Netzwerkschnittstellen](https://github.com/proxmox/pve-manager/blob/master/PVE/Service/pvestatd.pm), [Proxmox API Viewer](https://pve.proxmox.com/pve-docs/api-viewer/).

## Eigene Dateien als Galaxie — Mac mini

Die Funktion ist standardmäßig deaktiviert. Wähle einen eigenen, nicht sensiblen Datenordner; aktiviere sie durch Ergänzen deiner vorhandenen .env, zum Beispiel:

```dotenv
OBSERVER_FILES_ROOT=/Users/DEIN_NAME/Documents/ObserverFiles
OBSERVER_FILES_LABEL=Mac mini · Archiv
OBSERVER_FILES_MANIFEST=
```

Den tatsächlichen Benutzernamen verwenden und den Ordner selbst anlegen. Server neu starten. Ein ausdrücklich als OBSERVER_FILES_ROOT eingetragenes Home-Verzeichnis ist jetzt möglich. Die Dateisystemwurzel bleibt gesperrt; Symlinks und die bestehenden Schutzfilter bleiben aktiv. OBSERVER erfasst nur relative Namen, Typ, Dateigröße, Änderungszeit und – sofern vom Dateisystem gemeldet – Erstellungszeit. Eine fehlende Erstellungszeit wird ausdrücklich als „Von der Quelle nicht gemeldet“ angezeigt; ctime/mtime werden nicht als Ersatz ausgegeben. Es liest **keine Inhalte**. Versteckte Ordner/Dateien, gängige Geheimnisnamen, Schlüsseldateien sowie System-/Geheimnisordner werden ausgelassen. Normale Unterordner wie data, logs, vendor und node_modules werden innerhalb deiner ausdrücklich gewählten Datenwurzel ebenfalls erfasst. Symlinks bleiben ausgeschlossen. Diese Filter ersetzen nicht deine bewusste Auswahl eines geeigneten Ordners: andere Dateinamen können ebenfalls vertraulich sein.

Ein Scan läuft bei Bedarf über die Observer- oder Datei-Abfrage, höchstens einmal pro Minute. Er durchläuft **alle Unterordner ohne feste Tiefengrenze** und liest keine Dateiinhalte. Standardmäßig werden bis zu **250.000 Dateien und Ordner zusammen** inventarisiert. Bei größeren Datenbeständen lässt sich `OBSERVER_FILES_LIMIT=1000000` setzen (maximal eine Million). Bestehende .env-Werte behalten ihre Wirkung; bei einem früheren Wert von 100000 muss dieser für größere Bestände bewusst erhöht werden. Die Grenze schützt den Mac vor unbegrenzter Arbeit; sobald sie oder die Besuchsgrenze von mindestens einer Million Einträgen greift, wird der unvollständige Scan deutlich markiert. Nicht lesbare, gefilterte oder unsichere Einträge werden als ausgelassen gezählt. Ein Scan ist eine Momentaufnahme und keine atomare Dateisystem-Sicherung.

Der Browser lädt den **vollständigen erfassten Sternenkatalog in einer Antwort**. Jede erfasste Datei erhält genau einen eigenen Grafikpunkt; die Datei-Anzahl wird weder in Seiten zerlegt noch durch die Qualitätsstufe verringert. Bei 100.000 erfassten Dateien enthält der gemeinsame Grafikpuffer 100.000 Dateisterne. Die Hintergrundsterne und Nebel sind zusätzliches Dekor und werden nicht als Dateien gezählt. Niedrige Qualität reduziert ausschließlich das Dekor bzw. die Auflösung, keine Dateien. Sehr viele Punkte können sich aus der Ferne überlagern; durch Zoomen oder Suche lässt sich jede Datei einzeln fokussieren.

**Alle Dateien durchsuchen** sucht nach Namen und relativen Pfaden im vollständigen geladenen Inventar. Die Liste hat einen einzigen durchgehenden Scrollbalken, keine Weiter-/Zurück-Seiten. Damit große Bestände bedienbar bleiben, werden nur die gerade sichtbaren Listenzeilen als HTML erzeugt; alle Datei-Sterne bleiben davon unabhängig im Grafikpuffer. Pfeiltasten sowie Anfang/Ende navigieren auch durch große Suchlisten. Ein Treffer fokussiert seinen eigenen Stern; kein anderer Dateiausschnitt wird dafür geladen. Ordner lassen sich in der Liste oder im Inspektor als rekursiver Filter öffnen, über Pfadleiste oder **Alle Dateien anzeigen** kehrt man zum gemeinsamen Gesamtkosmos zurück.

Die vorhandene Observer-Momentaufnahme und ihr JSON-Export enthalten weiterhin nur eine Vorschau mit bis zu 1.200 Einträgen und vollständigen Summen. Die neue API `/api/observer/files/catalog` liefert den gesamten erfassten Katalog unabhängig von dieser Vorschau. Die frühere Seiten-API bleibt zur Kompatibilität lesbar; die aktuelle Oberfläche benutzt sie nicht mehr. Keine beliebigen Dateipfade aus dem Browser und keine Dateiinhalte.

Inventargröße ist die Summe der erfassten logischen Dateigrößen, keine belegte Plattenkapazität (Sparse-Dateien/Hardlinks können abweichen). Unterordner zeigen die Summe ihrer erfassten Dateien. Große Scans brauchen Zeit; die Datei-Anzeige wartet unabhängig von Proxmox-Netzwerkstatistiken und blockiert die Haupt-App nicht.

### Nur Galaxie + schwebende Datei-Notizen

Oben **✦**, im Datei-Atlas **Galaxie-Modus starten**, in den Einstellungen **Darstellung → Galaxie · schwebende Datei-Notizen** oder Taste **G** wählen. Direktstart: `/live?presentation=story`. Der Modus blendet die normalen Instrumente vollständig aus und zeigt eine große prozedurale Galaxie. Jeder erfassten Datei entspricht ein eigener Datenstern in derselben Galaxie. Eine gezeichnete Verbindungslinie führt zu einem schwebenden Dateinamen mit eingerückten Angaben zu Verzeichnis, Größe, Erstellung und Änderung; kein Hintergrundkasten. Lange Namen und Pfade sind visuell gekürzt, vollständig in der Dateisuche bzw. am Desktop per Tooltip zugänglich.

Die automatische Fahrt dauert pro Datei **18 Sekunden** (Langsam) bzw. **12 Sekunden** (Lebendig). Zuerst fliegt die Kamera auf den ausgewählten echten Dateistern zu. In der mittleren Phase umkreist sie ihn aus der Nähe; anschließend gleitet sie auf einer räumlichen Kurve durch die Sternwolke in Richtung der nächsten Datei. Die nächste Fahrt beginnt an der tatsächlichen vorherigen Kameraposition, ohne Teleport. Beim Zoom bleiben die anderen Dateien in derselben Welt vorhanden; die Kamera sieht je nach Ausschnitt einen Teil davon. Die ruhige Gesamtansicht bleibt im normalen Datei-Atlas erreichbar.

Die Steuerleiste verschwindet bei Inaktivität und erscheint bei Zeiger-/Tastaturbedienung wieder. ⌕ öffnet die gesamte Dateisuche direkt im Galaxie-Modus; ausgewählte Dateien werden anschließend ohne Moduswechsel angeflogen. Pfeiltasten wechseln Dateien, Leertaste pausiert die Bewegung, F schaltet Vollbild, G/Esc/Zurück beendet den Modus. Die Pause friert Kamera und Fahrtzeit ein. Der Rundgang besucht alle erfassten Dateien ohne Nachladen von Seiten und kehrt nach der letzten zur ersten zurück. Bei reduzierter Bewegung startet die Ansicht pausiert. Alle Kamera- und Lichtbewegungen sind künstlerische Effekte, keine tatsächlichen Dateizugriffe.

Ein Erstellungsdatum aus alten VM-Manifesten fehlt eventuell: den Sammler aktualisieren und das Inventar neu erzeugen. Auch dann kann das Dateisystem die Geburtszeit nicht anbieten. Die Galaxie zeigt Metadaten, keine gerade stattfindenden Dateizugriffe.

## Dateien aus einer VM — fertiger Metadaten-Sammler

Es wird kein SSH-Zugang eingerichtet und kein VM-Dateisystem automatisch geöffnet. Du kannst das kleine Skript in einer VM mit Node >=22 auf einem ausdrücklich gewählten Datenordner laufen lassen. Benötigt nur diese zwei Dateien in gleicher Struktur:

```text
scripts/observer-files.mjs
server/observer-files.mjs
```


```sh
node scripts/observer-files.mjs --root /srv/media --output /srv/observer-export/files.json --label "Ubuntu VM 101 · Media" --limit 250000 --watch
```

Der Ausgabeordner sollte außerhalb des gescannten Ordners liegen. Das Beispiel scannt jede Minute. Ohne `--watch` entsteht eine einzelne Momentaufnahme. Sammler braucht nur Leserechte für Metadaten und Schreibrechte am gewählten Exportziel, keine Root-Rechte. JSON-Datei über deinen vorhandenen sicheren Kopier-/Sync-Weg auf den Mac übernehmen. Es ist kein automatischer Transfer enthalten. Für einen laufenden Eindruck muss der Transfer regelmäßig erfolgen; ein einzelner Import wird als alter Inventarstand markiert.

Auf dem Mac, im Projekt:

```dotenv
OBSERVER_FILES_ROOT=
OBSERVER_FILES_MANIFEST=data/observer/files.json
```

Server neu starten. ROOT und MANIFEST sind Alternativen. Der Import erlaubt nur das dokumentierte Metadatenformat und relative sichere Pfade. Die Quelle wird als importiertes Inventar angezeigt; der Label sollte die VM eindeutig benennen. Das inventarisierte Dateisystem ist eine eigene Quelle und wird nicht automatisch mit Proxmox-Gästen oder Netzwerkverbindungen korreliert.

## Protokolle und Verbindungen — echter Zeek-Import

Proxmox-RRD enthält keine TCP-/UDP-/DNS-/TLS-Verbindungen. Dafür ist ein optionaler, fertiger Importer enthalten. Er liest eine **bereits vorhandene Zeek-conn.log im JSON-Zeilenformat**, verarbeitet deren Verbindungsmetadaten und erzeugt eine begrenzte Zusammenfassung. Er installiert Zeek nicht, startet keine Paketerfassung, fordert kein sudo an und verändert keine Netzwerkkonfiguration. Die Sichtbarkeit hängt vollständig von deinem vorhandenen Zeek-Sensor/Spiegelport bzw. seiner Logquelle ab.

Offizielles Format: [Zeek conn.log](https://docs.zeek.org/en/current/reference/logs/conn.html).

Auf dem Mac, aus dem Projektordner, mit deiner vorhandenen bzw. synchronisierten Logdatei:

```sh
npm run observer:zeek -- --input /Pfad/zu/conn.log --output data/observer/flows.json --scope "Homelab · Zeek-Sensor" --window 300 --watch
```

Dann in .env ergänzen und den App-Server neu starten:

```dotenv
OBSERVER_FLOW_FILE=data/observer/flows.json
```

Der Importer aktualisiert alle 30 Sekunden und liest maximal die letzten 8 MiB der aktuellen Logdatei. Bei Logrotation öffnet er beim nächsten Intervall den aktuellen Pfad erneut. TSV-Logs müssen zuvor in Zeek als JSON ausgegeben werden; der Importer konvertiert kein TSV. Bestehende Verbindungs-UIDs im Ausschnitt werden dedupliziert. Nur Datensätze mit gültigen IP-Adressen sowie vorhandenen, nicht negativen `orig_bytes` und `resp_bytes` gehen ein. Er berücksichtigt Verbindungen, deren `ts + duration` (oder ts ohne duration) im gewählten Zeitfenster liegt. Die Byte-Summe gehört zur gesamten jeweiligen Verbindung und ist kein gemessenes Datenvolumen ausschließlich innerhalb dieser fünf Minuten. Lange, noch nicht geloggte Verbindungen und durch Rotation/Tail-Begrenzung fehlende Einträge können fehlen.

Protokollnamen stammen aus Zeeks `service`; ohne Erkennung wird nur das Transportprotokoll angezeigt. Ein Port wird nicht als Beweis einer Anwendung interpretiert. QUIC/TLS usw. werden nur angezeigt, wenn der Sensor sie meldet. Orig/Resp meint **Originator/Responder**, nicht pauschal eingehend/ausgehend zum Proxmox-Server. Die Richtungen sind im Analysefenster ausdrücklich benannt. Quelle und Zeitfenster bleiben sichtbar; alte Dateien werden markiert. Nach längerem Ausfall bleibt die Zusammenfassung als letzter Stand lesbar, erzeugt aber keine aktuellen Protokollsterne mehr.

Begrenzung: 32 Protokollgruppen und 80 Verbindungen pro Feed; UI-Analyse zeigt die ersten 30 Verbindungen. Ein begrenzter Ausschnitt wird markiert. Der Zeek-Feed ist auf 2 MiB begrenzt, das größere Datei-Inventar auf 256 MiB und die konfigurierte Eintragsgrenze. Bei einem VM-Inventar müssen Sammler und App dieselbe ausreichend hohe Grenze verwenden. Alte Manifestversion 1 bleibt kompatibel; createdAt ist optional. Sammler schreiben atomar mit Modus 600, Backend-Fehler geben keine absoluten Quellpfade zurück.

## Darstellung, Privatsphäre und Dauerbetrieb

Alle Daten bleiben im lokalen Node-Backend und den freigegebenen LAN-/VPN-Browsern. Keine CDN-Skripte, externe Fonts, Tracker oder neue Cloud-Verbindungen. Zusätzliche Pfade und Zugangsdaten werden nicht als Browserkonfiguration ausgegeben. Die bekannten Host-/Origin-/LAN-Schutzgrenzen gelten auch für `/api/observer` und `/api/observer/files`. Keine neue Anmeldung; keine zusätzliche öffentliche Freigabe. Wer Zugriff auf diese bewusst freigegebene lokale App hat, kann auch die freigegebenen Metadaten sehen.

WebGL zeichnet prozedurale Spiralnebel, Sternfelder, Umlaufbahnen und Lichtströme. Diese Impulse sind **visuelle Effekte**, kein einzelner beobachteter Paketfluss und keine Dateizugriffserkennung. Datei-/Systemgrößen bestimmen die logische Darstellung; ihre Positionen sind keine physischen Koordinaten. Es gibt keinen Rückschluss, welche Verbindung welche Datei überträgt. Dafür wäre eine zusätzliche Quelle für Dateizugriffe mit sauberer Zuordnung nötig.

Die normale App bleibt schwarz-weißes Liquid Glass; OBSERVER unterstützt zusätzlich Aurora/Nebula und die monochrome Palette. Qualität automatisch reduziert die Partikelzahl auf schmalen Displays; Eco spart weiter. Ohne WebGL bleibt ein vereinfachter Canvas-Raum mit allen Messwerten und Bedienelementen. Daten werden getrennt von der Animation geladen; Gerätefehler blockieren weder Einstieg noch Navigation. Bei unsichtbarem Tab pausieren Grafik und Poller; die zentrale Energieaufzeichnung läuft wie bisher im Backend. Mehrstündigen Betrieb, Bildschirm-Energiesparen und GPU-Last bitte auf deinem tatsächlichen Monitor prüfen.

## Dein gesamtes Home-Verzeichnis

Mit v0.10 genügt die ausdrücklich gewählte Wurzel; die frühere Codeänderung aus v0.9 ist nicht mehr nötig. In deiner bestehenden .env:

```dotenv
OBSERVER_FILES_ROOT=/Users/finnhadem
OBSERVER_FILES_LABEL=Mac mini · Finn
OBSERVER_FILES_MANIFEST=
OBSERVER_FILES_LIMIT=1000000
```

Alten Server beenden, `npm start`, `/live` neu laden. Versteckte Dateien, Library/System, gängige Geheimnis-/Schlüsselnamen, Symlinks und unlesbare Einträge bleiben ausgelassen. Namen und Metadaten sind für berechtigte LAN-/VPN-Besucher dieser App sichtbar. macOS-Leserechte werden respektiert; die App umgeht keine Betriebssystemberechtigungen. Bei großen Beständen dauert der erste Scan und die Übertragung länger. Im Demo-Modus wird diese .env nicht gelesen. Für den eigenständigen CLI-Sammler ist bei einer Home-Wurzel zusätzlich `--allow-home` nötig.

## Große Inventare

Jeder erfasste Dateistern wird im WebGL-Puffer gehalten und gemeinsam gezeichnet; es werden keine zufälligen Stichproben anstelle der Dateien verwendet. Nicht alle Namen werden gleichzeitig über das Bild geschrieben. Die Helligkeit passt sich der Sternendichte an, damit große Mengen nicht zu weißen Flächen werden. Die räumliche Auswahl nutzt eine separate Grafik-ID pro Datei; die Suche bleibt als präzise Alternative erreichbar. Im Canvas-Fallback bleibt die vollständige Population enthalten, bei sehr großen Beständen mit deutlich reduzierter Bildrate. Speicherbedarf und Startzeit steigen mit der Dateimenge und Pfadlänge. Eine Million Einträge ist eine konfigurierbare Obergrenze, keine Zusage gleicher Bildrate auf jedem Gerät. Schutzfilter und Inventargrenzen werden weiterhin ausgewiesen.
