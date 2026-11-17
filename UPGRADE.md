# Auf Version 0.3 mit Liquid Glass wechseln

1. Den bisherigen Backendserver mit Ctrl+C beenden.
2. Die ZIP in einen neuen Ordner entpacken.
3. Deine bisherige .env in den neuen Projektordner kopieren und chmod 600 .env ausführen.
4. Die Proxmox-CA wieder am unter PVE_CA_FILE konfigurierten Pfad ablegen. Bei certs/pve-root-ca.pem den Unterordner certs übernehmen. Absolute Dateipfade können bleiben. Dasselbe gilt für separate Secret-Dateien.
5. Falls vorhanden, services.json übernehmen.
6. Im neuen Ordner npm start ausführen und die Browserseite neu laden. Kein npm install erforderlich.

Alle bestehenden Funktionen und Zugangsdaten bleiben verwendbar. Es sind keine neuen .env-Einträge nötig. Die .env.example ist ausschließlich eine Vorlage und soll deine funktionierende .env nicht ersetzen. Bei Verwendung des optionalen LaunchAgent dessen Projektpfad aktualisieren.

## Darstellung

Liquid Glass ist standardmäßig aktiv. Unter Verbindungen → Darstellung kann Weniger Transparenz gewählt werden. Diese Präferenz wird mit deinen Favoriten im gleichen Browserprofil gespeichert. Systemvorgaben für reduzierte Bewegung/Transparenz und mehr Kontrast werden bei Browserunterstützung berücksichtigt. Ohne Hintergrundunschärfe-Unterstützung gibt es deckende Flächen.

Die Glasoptik ist eine CSS-Umsetzung für den Browser, keine native Apple-Komponente. Keine Offline-Steuerung; der Node.js-Backendserver muss erreichbar bleiben. Web-Konsole, Gast-Steuerung und alle LAN-/VPN-Schutzmechanismen sind weiterhin enthalten.
