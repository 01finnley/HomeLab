# Update auf v0.4

1. Aktuelles Projekt und lokale Konfiguration sichern. Alten Node-Server mit Strg+C stoppen; bei Autostart den bestehenden Dienst anhalten.
2. `iDrac_management_v0.4.zip` vollständig in einen neuen Ordner entpacken. Den gesamten neuen Projektordner in VS Code öffnen.
3. `.env` aus deinem bisherigen Projekt übernehmen. **Keine neuen Pflichtvariablen.** Nicht die Beispiel-Datei über deine funktionierende Konfiguration kopieren.
4. Deine CA-Datei (z. B. `pve-root-ca.pem`), optionale Secret-Dateien und `services.json` an dieselben relativen Pfade im neuen Projekt kopieren. Bei absoluten Pfaden deren Gültigkeit prüfen. `.env` und Secret-Dateien müssen nur für deinen Benutzer lesbar sein: `chmod 600 .env`.
5. Bei Bedarf `logs/` aus der alten Version übernehmen, um das Aktionsprotokoll zu behalten. Das ZIP enthält keine Betriebslogs.
6. Im neuen Projektordner `npm start`. Aufrufen: `http://127.0.0.1:3100`. Browser neu laden, bei alten Darstellungsresten einmal ohne Cache.
7. Bei LaunchAgent-Autostart den hinterlegten Projektpfad auf den neuen Ordner anpassen und den Dienst mit den vorhandenen Startanweisungen neu laden. Sonst kann weiter die alte Version laufen.

Es gibt keine Datenbankmigration und keine Paketinstallation. Node.js >=22 und das bereits eingerichtete ipmitool genügen.

Browser-Einstellungen bleiben bei derselben Adresse und demselben Browser erhalten. Ein Wechsel von `localhost` zu `127.0.0.1`, eine andere LAN-IP oder ein anderer Port erzeugt einen anderen Browser-Speicher. Über Verbindungen → „Notizen & Einstellungen sichern“ / „Sicherung einlesen“ kannst du lokale Daten zwischen Geräten übertragen.

Neu: Monitor, Hinweiszentrum, Schnellsuche (⌘K/Strg+K), Sensorfilter/Export, Listenansicht, Gast-Notizen, lokale Sicherungen, Abfragepause und beobachtete Statuswechsel. Bestehende Steuerung und Schutzmaßnahmen bleiben erhalten.

Nach Backend-Neustart beginnt der Verlauf neu. Gespeicherte Notizen und Einstellungen bleiben im Browser. Konsole weiterhin über Proxmox-Browseranmeldung mit VM.Console.
