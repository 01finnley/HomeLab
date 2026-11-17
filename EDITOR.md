# Workspace v0.11 · Der lokale Texteditor

Der Editor unter **/editor** ergänzt deine bestehende App. Er öffnet einen ausdrücklich freigegebenen Projektordner, zeigt dessen Unterordner und bearbeitet einzelne UTF-8-Textdateien in Tabs. Der Einstieg befindet sich auf Home und im Datei-Atlas bei „Datei / Ordner im Editor öffnen“. Der Galaxie-Modus hat ebenfalls einen Bearbeiten-Link. Die Galaxie bleibt offen; der Editor öffnet in einem eigenen Tab.

## Schnell einrichten

Du kannst deine bestehende .env vollständig behalten. Ergänze nur diese Werte, mit deinem tatsächlichen **Projektordner**:

```dotenv
EDITOR_ROOT=/Users/finnhadem/Projects/MeinProjekt
EDITOR_WRITE_ENABLED=true
EDITOR_LABEL=Mein Projekt
EDITOR_MAX_KIB=1024
```

Der Ordner muss bereits existieren. Ein eigener Ordner außerhalb des Management-App-Ordners ist erforderlich. Ohne EDITOR_ROOT ist der Editor deaktiviert. Mit EDITOR_WRITE_ENABLED=false ist er lesend nutzbar. Änderungen an .env benötigen einen Serverneustart. Die .env bleibt mit `chmod 600 .env` geschützt. Es gibt weder neue Zugangsdaten noch zusätzliche Proxmox-Tokenrechte.

Für eine gemeinsame Galaxie und den direkten Einstieg sollte derselbe Ordner oder ein übergeordneter Metadatenordner verwendet werden:

```dotenv
OBSERVER_FILES_ROOT=/Users/finnhadem/Projects
EDITOR_ROOT=/Users/finnhadem/Projects/MeinProjekt
```

Die Galaxie darf weiterhin dein ausdrücklich konfiguriertes Home inventarisieren. **Das erteilt dem Editor keinen Zugriff auf dein ganzes Home.** Ein Home- oder Dateisystemwurzelordner ist als EDITOR_ROOT gesperrt. Absolute Systempfade werden nicht über eine Browseranfrage akzeptiert. Der Editorordner kann nach Neustart geändert werden; ein Tab enthält immer nur den konfigurierten Workspace.

## Welche Rechte braucht der Mac?

Starte Node unter deinem normalen Mac-Benutzer. Für einen ihm gehörenden Projektordner sind gewöhnlich keine zusätzlichen Rechte nötig. Der Benutzer des Node-Prozesses braucht Lesen der Dateien sowie Lesen, Schreiben und Betreten der beteiligten Ordner. Das Schreiben des Ordners ist wichtig: Speichern ersetzt die Datei atomar durch eine neue Datei am selben Ort. Die normalen Unix-Modusbits der Datei werden übernommen. Eigentümer, ACLs und erweiterte Attribute der ursprünglichen Datei werden dabei nicht vollständig repliziert; verwende eigene gewöhnliche Projektdateien auf einem lokalen Dateisystem.

Prüfen, ohne etwas zu ändern:

```sh
whoami
ls -ld /Users/finnhadem/Projects/MeinProjekt
ls -l /Users/finnhadem/Projects/MeinProjekt
```

Wenn dieser Ordner dir gehört, kannst du ausschließlich für diesen Ordner das Lesen/Schreiben für dich ergänzen:

```sh
chmod u+rwx /Users/finnhadem/Projects/MeinProjekt
```

Für eine konkret betroffene, dir gehörende Textdatei:

```sh
chmod u+rw /Users/finnhadem/Projects/MeinProjekt/datei.txt
```

Unterordner benötigen dieselben passenden Ordnerrechte. Nicht pauschal dein Home oder fremde Verzeichnisse ändern. Kein chmod 777 und die App nicht mit sudo/root starten. Gehört das Projekt einem anderen Konto, im Finder den Projektordner markieren → Ablage → Informationen → „Freigabe & Zugriffsrechte“ und dem **ausführenden Mac-Benutzer** gezielt „Lesen & Schreiben“ zuweisen. [Apple-Anleitung](https://support.apple.com/de-de/guide/mac-help/mchlp1203/mac).

Bei EPERM trotz passender Unix-Rechte kann macOS den Zugriff der startenden Anwendung auf geschützte Ordner verweigern. Beachte die Dateizugriffsabfrage für die tatsächlich startende Anwendung (z. B. Terminal oder VS Code). Ein eigener lokaler Ordner unter ~/Projects erleichtert die Einrichtung. Ein LaunchAgent hat seinen eigenen Ausführungskontext. Es wird kein automatischer Festplattenvollzugriff eingerichtet.

## Dateien innerhalb einer Proxmox-VM

Ein Proxmox-API-Token und ein importiertes OBSERVER_FILES_MANIFEST liefern **keinen Dateiinhaltszugriff**. Der Editor arbeitet mit dem Dateisystem des Mac, auf dem Node läuft. VM-Dateien müssen zuerst als ausdrücklich freigegebener Ordner am Mac verfügbar sein, etwa über eine von dir eingerichtete Dateifreigabe. Diese Version richtet weder SSH-Zugang noch einen Agenten oder Mount automatisch ein. Ein Metadatenstern außerhalb des Editorordners öffnet die Editor-Ansicht mit einem verständlichen Hinweis, statt eine andere Datei vorzutäuschen.

## Bedienung

- Links Ordner aufklappen; Dateien öffnen sich in bis zu zwölf Tabs. Der Ordnerast in der normalen Atlasansicht zeigt seine Dateien mit Verbindungslinien und einer weichen Auffächerung. Im automatischen Galaxieflug bleibt die Sternwolke erhalten.
- ⌘P / Ctrl+P sucht rekursiv nach Dateinamen und Pfaden. Die Suche meldet ihre Grenze (100 Treffer / 20.000 besuchte Einträge). Ein Verzeichnis zeigt bis zu 2.000 unmittelbar enthaltene Einträge; größere Projektwurzeln auf kleinere Bereiche begrenzen. Das beeinflusst die vollständige Galaxie-Inventarisierung nicht.
- ⌘S / Ctrl+S speichert die aktive Datei. Ein Punkt am Tab kennzeichnet den ungespeicherten Entwurf.
- ⌘F / Ctrl+F sucht und ersetzt in der aktiven Datei, wahlweise mit Groß-/Kleinschreibung. Ersetzungen sind literal, keine regulären Ausdrücke. Speichern ist immer ein eigener Schritt.
- ⌘B / Ctrl+B blendet den Dateibaum um. Auf dem Handy öffnet er als Seitenleiste und schließt nach der Dateiauswahl.
- Neue Textdatei oder Ordner über ＋ / ▱ anlegen. Vorhandene Ziele werden nicht überschrieben; der übergeordnete Ordner muss bestehen.
- Escape verlässt das Eingabefeld. Tab fügt zwei Leerzeichen ein. Rückgängig verwendet die native Textbearbeitung des Browsers.
- Zeilennummern, Position, Grundsyntaxfärbung und Schriftgröße helfen bei der Orientierung. Keine Codeausführung, kein Terminal, keine Erweiterungen, kein Sprachserver. Große Texte über 120.000 Zeichen werden zur Entlastung ohne Syntaxfarben dargestellt.

UTF-8 bis standardmäßig 1 MiB pro Datei (EDITOR_MAX_KIB: 64–2048). UTF-8-BOM und einheitliche LF/CRLF/CR-Zeilenenden bleiben erhalten. Gemischte Zeilenenden werden nur nach Bestätigung zu LF vereinheitlicht. Binärdateien, versteckte Dateien, vertrauliche Dateinamen, Schlüssel, System-/Library-Pfade, node_modules, logs und certs sind gesperrt. Symlinks und Dateien mit mehreren Hardlinks sind gesperrt. Die Management-App selbst darf nicht innerhalb der Editorfreigabe liegen und umgekehrt. Andere Textdateien können trotzdem sensible Inhalte enthalten: wähle nur einen geeigneten Projektordner.

## Konflikte, Entwürfe und Sicherungen

Jedes Lesen liefert eine Version aus Inhalt und Dateimetadaten. Vor dem Schreiben und unmittelbar vor dem atomaren Ersetzen wird diese erneut geprüft. Zwei Browser-Tabs können nicht still dieselbe Ausgangsversion überschreiben. Ändert ein externer Editor die Datei, bleibt dein Entwurf erhalten; „Entwurf sichern“ lädt eine Textkopie herunter, „Neu laden“ fragt vor dem Verwerfen. Während eines laufenden Speicherns neu getippte Änderungen bleiben als neuer ungespeicherter Entwurf erhalten.

Entwürfe werden **nicht** in localStorage gespeichert oder automatisch auf die Festplatte geschrieben. Beim Verlassen warnt der Browser soweit unterstützt; insbesondere beim Beenden einer mobilen App ist das nicht garantiert. Bewusst speichern oder den Entwurf herunterladen.

Vor jedem tatsächlich geänderten Speichern wird die vorherige Version in **data/editor-backups/<Pfad-Hash>/** als private JSON-Datei gesichert. Enthält relativen Pfad, Zeit und Originalbytes in Base64. Maximal zehn Versionen pro Datei; ältere werden entfernt. Keine HTTP-Route liefert diese Sicherungen aus. Schreibabsicht und Ergebnis stehen ohne Dateiinhalte im vorhandenen lokalen Audit. Im Demo-Modus liegen Workspace und Sicherungen getrennt unter data/demo-editor-*.

Eine Sicherung in eine **neue** Datei exportieren:

```sh
node scripts/editor-backup.mjs --source data/editor-backups/HASH/DATEI.json --output /Users/finnhadem/Projects/wiederhergestellt.txt
```

HASH/DATEI.json durch die vorhandene Sicherung ersetzen. Das Ziel darf noch nicht existieren. Danach in Ruhe vergleichen und bei Bedarf übernehmen. Die Sicherungen sind keine vollständige Projekt- oder Versionsverwaltung; die Gesamtgröße wächst mit der Zahl bearbeiteter Dateien. data/ deshalb privat halten, Platz prüfen und vor Updates mitnehmen. Ein abgestürzter Prozess kann eine versteckte .editor-*.tmp-Datei hinterlassen; nach Beenden aller Instanzen kann diese gelöscht werden.

## Zugriffsgrenze

Wie bisher kein zusätzlicher UI-Login: **jeder zugelassene LAN-/VPN-Teilnehmer kann freigegebene Inhalte lesen und bei aktivierter Schreibfreigabe ändern.** ALLOWED_CIDRS, ALLOWED_HOSTS und Firewall auf deine vertrauenswürdigen Geräte begrenzen, keine Internet-Portfreigabe; für nicht vertrauenswürdige Netze TLS/VPN verwenden. Die bestehenden Origin-, CSRF-, CSP- und Anfragenlimits gelten auch für den Editor. API-Anfragen und Sicherungen erhalten keine .env-Zugangsdaten.

Die Prüfungen verhindern gewöhnliche Pfadtraversierung, Verknüpfungen und versehentliche Überschreibungen. Sie sind keine Isolation gegen lokale Prozesse, die gleichzeitig Ordner umbenennen oder gezielt Rechte/Verknüpfungen austauschen. Keine gemeinsam mit unzuverlässigen Benutzern beschreibbaren Wurzeln, Systemdateien oder aktiven Datenbanken freigeben. Netzwerkdateisysteme mit anderen Sperr-/Rename-Semantiken wurden nicht geprüft.

## Ausprobieren

```sh
npm run demo
```

Dann /editor öffnen. Die Demo ignoriert deine .env und legt ausschließlich einen kleinen eigenen Beispiel-Workspace im neuen App-Ordner an. Deine vorhandene App-Instanz vorher beenden oder für die Demo einen anderen PORT verwenden. Node >=22; kein npm install, kein Build, kein CDN.
