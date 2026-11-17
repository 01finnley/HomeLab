# Schnell von 0.1 auf 0.2 wechseln

Deine bestehende `.env` bleibt kompatibel. Es werden keine neuen Zugangsdaten und kein neuer Token benötigt.

1. Den alten Backendserver im Terminal mit **Ctrl+C** beenden.
2. `iDrac_management_v0.2.zip` in einen **neuen Ordner** entpacken. Den alten Ordner als Rückfalloption behalten.
3. Deine gesicherte `.env` direkt in den neuen Projektordner kopieren. Anschließend `chmod 600 .env` ausführen.
4. Deine öffentliche Proxmox-CA-Datei an den in `PVE_CA_FILE` genannten Ort kopieren. Bei `PVE_CA_FILE=certs/pve-root-ca.pem` muss sie im neuen Ordner unter `certs/pve-root-ca.pem` liegen. Bei einem absoluten Pfad kann die Datei am ursprünglichen Ort bleiben.
5. Den neuen Projektordner in VS Code öffnen und `npm start` ausführen. Kein `npm install` nötig. Node.js 22+ und dein bestehendes ipmitool werden weiterverwendet.
6. Die bisherige Browseradresse öffnen und die Seite neu laden. Ein bereits geöffnetes 0.1-Fenster besitzt nach dem Neustart einen veralteten Sicherheits-Token; deshalb neu laden.

**Nicht die neue `.env.example` über deine funktionierende `.env` kopieren.** Sie ist nur eine Vorlage für die Ersteinrichtung. Alles läuft zunächst mit deinen bestehenden Freigabe-Flags, Port-/Netzwerkeinstellungen und deinem CA-Pfad.

Falls du einen LaunchAgent verwendest, dessen Projektpfad auf den neuen Ordner ändern und den LaunchAgent neu laden. Label und Benutzerbetrieb bleiben unverändert; nicht beide Versionen gleichzeitig auf Port 3100 starten.

## Zusätzliche Rechte für neue Details

Die bestehenden `PVEAuditor`-Rechte für **Benutzer und API-Token** decken den normalen Lesebereich ab. Optional:

- **VM-Gast-IP-Adressen:** QEMU Guest Agent innerhalb der VM installieren, in Proxmox aktivieren und die Informationsabfrage freigeben. Auf aktuellen PVE-Versionen heißt das Privileg `VM.GuestAgent.Audit`. Bei älteren Versionen den passenden Eintrag im API Viewer prüfen. Ohne Agent/Recht bleibt die übrige Ansicht nutzbar.
- **Web-Konsole:** dein interaktiv angemeldeter Proxmox-Benutzer braucht `VM.Console` auf dem Gast. Die Konsole öffnet sich direkt in Proxmox; API-Tokens können die interaktive Anmeldung nicht ersetzen. Privilege Separation kann aktiviert bleiben.
- **Power-Aktionen:** wie bisher `VM.PowerMgmt` für Benutzer und Token; `PVE_ACTIONS_ENABLED=true` in `.env`.

Manche Rechtefehler erzeugen leere Ressourcenlisten statt HTTP 403. In der App „Verbindungen“ prüfen; weiterhin Leserechte auf `/` mit Vererbung für beide Identitäten vergeben, wenn die gesamte Umgebung sichtbar sein soll.

## Webdienste direkt öffnen

Optional `services.example.json` nach `services.json` kopieren. Die IPs und VM-IDs in der Vorlage sind **Beispiele**; auf deine tatsächlichen Dienste ändern. Dann eine zusätzliche Zeile in deiner vorhandenen `.env` ergänzen:

```dotenv
SERVICES_FILE=services.json
```

Beispiel für einen vorhandenen Gast:

```json
[
  {
    "vmid": 100,
    "node": "pve",
    "type": "qemu",
    "label": "Home Assistant",
    "url": "http://10.0.10.110:8123/"
  }
]
```

Backend neu starten. Der Link erscheint unter „Schnellzugriff“ in der Gast-Detailansicht. Unterstützt sind private IPv4-Adressen über HTTP/HTTPS; keine Zugangsdaten, Token, Query-Strings oder Fragmente in URLs. Der Server prüft diese Links nicht auf Erreichbarkeit und ruft sie nicht selbst auf. Öffnen erfolgt vom Browser aus, deshalb muss dein Bediengerät den Dienst erreichen können. `node` und `type` können weggelassen werden; in Clustern sind sie zur eindeutigen Zuordnung sinnvoll.
