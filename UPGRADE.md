# Update auf v0.6

1. Alten Server beenden. Neues ZIP vollständig in einen neuen Projektordner entpacken.
2. Bestehende `.env`, CA-Datei, Secret-Dateien und `services.json` übernehmen. Keine neuen Pflichtvariablen und keine Paketinstallation. Dateipfade prüfen, `.env` / Secrets weiter mit Modus 600 schützen.
3. Falls vorhanden, **den ganzen `data/`-Ordner übernehmen**. Darin stehen Energiedaten, Tarife und Journal. Bei abweichendem ENERGY_DATA_DIR denselben privaten Datenordner weiterverwenden. Beim ersten Wechsel von v0.4 gibt es noch keinen dauerhaften Energieverlauf; die Aufzeichnung beginnt mit v0.5. Alte kurze RAM-Messfenster werden nicht nachträglich zu historischen Verbräuchen erklärt.
4. Bei Bedarf `logs/` übernehmen, um das Aktionsprotokoll zu erhalten. Laufende .lock-Dateien bei sauber beendetem Server sollten entfernt sein; keinen aktiven Energieordner von zwei Instanzen beschreiben lassen.
5. `npm start` im neuen Projektordner. Browser neu laden. Falls noch kein Tarif gesetzt ist, unter Energie deinen tatsächlichen Arbeitspreis in €/kWh speichern. Vorhandene Tarife werden übernommen. Echte Aufzeichnung läuft danach automatisch auch ohne geöffneten Browser, solange Node und Mac aktiv sind.
6. Bei LaunchAgent-Autostart Projektpfad anpassen und den bestehenden Dienst mit den vorhandenen Betriebshinweisen neu starten. Sonst kann noch die alte Version laufen.

Neu: Home als Startmenü, vier feste Kategorien **Home / Server / Dienste / Energie** und eine schwarz-weiße Glasleiste mit vier separaten Kacheln. Hardware und Monitor findest du unter Server, Aktivitäten und Einstellungen über Home. Die bisherigen Funktionen bleiben vollständig erhalten. Der einmalige Startbildschirm wartet auf die Oberfläche, während Gerätedaten erst in den Kategorien laden. Beim Wechseln gibt es keine Vollbild-Ladeanimation; Navigation bleibt auch bei langsamer oder ausgefallener Verbindung verfügbar.

Darstellung, Favoriten und Notizen bleiben im selben Browser und unter derselben Adresse erhalten. Browser-Sicherungen aus alten Versionen bleiben kompatibel; bisherige farbige Akzente erscheinen als neutrale Glasnuancen. Browser nach dem Update neu laden. Direkte Links wie `#hardware`, `#monitor`, `#settings` und `#guest/pve/qemu/100` bleiben gültig. Die Messung im Hintergrund, historische kWh/Kosten und Tarife werden durch diese Navigation nicht verändert.

Die bisherige .env ist direkt weiterverwendbar. Neue optionale ENERGY_-Werte sind in .env.example beschrieben. Demo-Daten bleiben in einem getrennten Ordner und werden nie als reale Messung übernommen.
