# Update auf v0.5

1. Alten Server beenden. Neues ZIP vollständig in einen neuen Projektordner entpacken.
2. Bestehende `.env`, CA-Datei, Secret-Dateien und `services.json` übernehmen. Keine neuen Pflichtvariablen und keine Paketinstallation. Dateipfade prüfen, `.env` / Secrets weiter mit Modus 600 schützen.
3. Falls vorhanden, **den ganzen `data/`-Ordner übernehmen**. Darin stehen Energiedaten, Tarife und Journal. Bei abweichendem ENERGY_DATA_DIR denselben privaten Datenordner weiterverwenden. Beim ersten Wechsel von v0.4 gibt es noch keinen dauerhaften Energieverlauf; die Aufzeichnung beginnt mit v0.5. Alte kurze RAM-Messfenster werden nicht nachträglich zu historischen Verbräuchen erklärt.
4. Bei Bedarf `logs/` übernehmen, um das Aktionsprotokoll zu erhalten. Laufende .lock-Dateien bei sauber beendetem Server sollten entfernt sein; keinen aktiven Energieordner von zwei Instanzen beschreiben lassen.
5. `npm start` im neuen Projektordner. Browser neu laden. Einmal unter Energie deinen tatsächlichen Arbeitspreis in €/kWh speichern. Echte Aufzeichnung läuft danach automatisch auch ohne geöffneten Browser, solange Node und Mac aktiv sind.
6. Bei LaunchAgent-Autostart Projektpfad anpassen und den bestehenden Dienst mit den vorhandenen Betriebshinweisen neu starten. Sonst kann noch die alte Version laufen.

Neu: eigene Kategorie Energie mit permanenten Tageswerten, Zeitraumwahl, Diagrammen, Messprotokoll, CSV/JSON, zentralen Tarifen und Aktivitätszuordnung. Verbindungen → Dein Look bietet Lichtakzente und sanfte bzw. ruhige Glasbewegungen. Auf kleinen Displays findest du weitere Bereiche unter Mehr.

Die bisherige .env ist direkt weiterverwendbar. Neue optionale ENERGY_-Werte sind in .env.example beschrieben. Demo-Daten bleiben in einem getrennten Ordner und werden nie als reale Messung übernommen.
