# v0.23 · Panels und Wiederverbindungsstatus

Raumkino und Show kennen jetzt die sechs LSC-Panels als Reihe vor der Soundbar unter der Leinwand. Die Kamerafahrt besucht die neue Lichtgruppe; die Show-Seite „Lichtstimmung“ enthält eine vierte Farbanzeige. Erst echte aktuelle Gerätedaten ergeben eine Livefarbe, andernfalls bleiben die Panels neutral und als unbekannt markiert. Details: [LSC.md](LSC.md).

Bei eingeschaltetem Ambilight zeigt die Show auch den Wiederverbindungsstatus. Ein Kamera-/Lichtausfall schaltet den gewünschten Modus nicht ab. Mit eingerichteten Panels werden oberer und unterer Leinwandbereich getrennt ausgewertet. Uhrzeit, Präsenz, Wetter, Sonnenzeiten, Systemwerte, Stadttexte und eigene Inhalte bleiben erhalten.

---

# Neue Show-Ansichten in v0.22

Zusätzlich zu Raumkino, Wetter, Raumüberblick, Viersen und eigenen Texten gibt es:

- **Dein Tageslicht:** berechneter Sonnenauf-/untergang für Viersen, Tageslichtdauer und verbleibende Minuten. Kommt mit den vorhandenen Open-Meteo-Daten; keine Standortabfrage im Browser.
- **Deine Systeme:** iDRAC-Ein/Aus-Status, Proxmox-CPU, RAM, bestätigte Leistungsaufnahme und aktive Gäste. Fehlende oder veraltete Werte bleiben als unbekannt gekennzeichnet. Kein Hochrechnen des Verbrauchs bei ausgeschaltetem Server.
- **Lichtstimmung:** gemeldete WiZ-/Tapo-Farben und Ambilight-Status. Hue ohne Anbindung bleibt unbekannt. Einstieg zur Kalibrierung unter /ambilight.

Alles ist unter ⚙ einzeln abschaltbar. Die Uhr und Anwesenheit bleiben sichtbar; die Raumfahrt bleibt Teil jeder Runde. System- und Ambilight-Daten werden alle 30 Sekunden aktualisiert, Lichtwerte über die bestehende Geräteabfrage. Die Lichtseite schaltet selbst keine Geräte. Der ursprüngliche Kinomodus unter /room bleibt separat.

---

# Showmodus · v0.21

Die neue Daueranzeige für dein Fire-Tablet und deinen zweiten Monitor: **`/show`**. Das ursprüngliche **`/room`** bleibt das reine Raumkino. Beides ist auf Home und in Devices erreichbar. Die Hauptnavigation hat weiter vier Kategorien.

## Auf dem Mac mini starten

Bestehende Konfiguration übernehmen, Server wie bisher mit `npm start` starten. Öffne im Browser die Mac-mini-Adresse mit `/show`, zum Beispiel `http://10.0.10.7:3100/show`, sofern diese IP weiterhin die Adresse deines Mac mini ist und in ALLOWED_HOSTS freigegeben ist. In WallPanel dieselbe Adresse als Startseite hinterlegen. `localhost` auf dem Tablet bezeichnet das Tablet, nicht den Mac mini.

`npm run show` öffnet die Anzeige auf dem Mac mini; `npm run room` das bisherige Raumkino. Beide Befehle benötigen einen bereits laufenden Server.

## Was im Wechsel erscheint

- **Dein Zimmer:** vorhandene Kamerafahrt mit aktuellen Lichtfarben, Geräten und optionalem, grob geschätztem Personen-Nebel.
- **Wetter:** Viersen, Modelltemperatur, gefühlte Temperatur, Wind, Luftfeuchte, Tagesbereich und sechs kommende Stunden einschließlich Regenwahrscheinlichkeit. Das ist kein Raumtemperatursensor und keine lokale Wetterstation.
- **Raumüberblick:** aktuelle Lichtzustände, Helligkeit, Kameraverfügbarkeit und letzte Sichtung. Hue ohne Bridge bleibt ausdrücklich unbekannt. Die etwa 11,5 m² stammen aus deinen ungefähren Maßen 3,60 × 3,20 m.
- **Viersen:** drei wechselnde, redaktionell zusammengestellte Stadtgeschichten mit direktem Quellenlink. Allgemeines Stadtwissen, kein automatisch aktualisierter Nachrichtenfeed.
- **Eigene Notizen:** optionale Texte aus deiner lokalen Datei.

Uhrzeit (Europe/Berlin), Datum und Anwesenheitsstatus bleiben sichtbar. Eine unterbrochene Kamera wird nicht als leerer Raum ausgegeben. Die Show öffnet weder Kamera noch Mikrofon des Browsers. Deine bisherigen Freigaben auf dem Mac mini gelten weiter.

## Bedienung

Tippen, Mausbewegung oder eine Taste blendet die Leiste ein; sie verschwindet nach wenigen Sekunden. `‹` / `›` wechseln die Ansicht, `Ⅱ` pausiert Show und Kamerafahrt, `◎` schaltet den geschätzten Personen-Nebel, `⚙` öffnet Einstellungen und `⛶` Vollbild. Pfeiltasten wechseln ebenfalls, Leertaste pausiert, F öffnet Vollbild. In Formularen werden diese Tasten nicht abgefangen. Alle Funktionen sind auch per Tastatur erreichbar.

Die Auswahl der Inhalte und das Tempo (20, 35 oder 60 Sekunden) werden im jeweiligen Browser gespeichert. Die Raumfahrt dauert jeweils doppelt so lange. Auch wenn alle optionalen Inhalte ausgeschaltet sind, bleibt das Raumkino erhalten. Im Hintergrundtab pausieren Show, Animation und Abfragen. Auf Infoseiten pausiert die 3D-Berechnung, um das Tablet zu entlasten. Kamera-Erkennung und Lichtautomatik auf dem Server laufen weiter. Bildschirm-Wachhalten wird versucht; für einen zuverlässig dauerhaft eingeschalteten Bildschirm bitte WallPanels Anzeige-Einstellungen nutzen.

## Eigene Texte

1. `show.example.json` in `show.json` kopieren.
2. `title`, `text` und optional `label` bearbeiten.
3. In der bestehenden `.env` ergänzen: `SHOW_CONTENT_FILE=show.json`.
4. Server auf dem Mac mini neu starten.

Maximal 12 Notizen: Titel bis 80, Text bis 280 und Label bis 32 Zeichen. Nur Text, kein HTML. Die Datei bleibt auf dem Mac mini und wird nicht an den Wetterdienst übertragen. Beim Update die eigene `show.json` mitnehmen. Ungültiges JSON wird beim Start mit einer Fehlermeldung abgewiesen.

## Wetter und Offline-Verhalten

Der Mac mini ruft ausschließlich die feste Open-Meteo-HTTPS-Adresse mit öffentlichen Koordinaten des Viersener Stadtzentrums ab. Keine Benutzer-, Kamera-, Mikrofon- oder Journalinformationen werden mitgesendet. Kein API-Schlüssel nötig für diese private, nicht kommerzielle Nutzung. Zugriff auf `api.open-meteo.com:443` ist dafür erforderlich. Browser-Anfragen gehen ausschließlich an deinen lokalen Server.

Der Server teilt sich einen 15-Minuten-Cache zwischen allen Displays; Fehler werden höchstens einmal pro Minute erneut geprüft. Letzte Daten werden bei Ausfällen als alter Stand markiert und spätestens nach sechs Stunden verworfen. Die übrige Show läuft ohne Internet weiter; Stadtwissen und eigene Texte sind lokal enthalten. `SHOW_WEATHER_ENABLED=false` verhindert ausgehende Wetterabfragen vollständig. Die Checkbox in der Show blendet die Wetterseite für den jeweiligen Browser aus.

Im Demo-Modus bleiben Wetter, Raum- und Kameradaten simuliert; er liest keine .env und benutzt keine Kamera, kein Mikrofon und keinen Wetterdienst.

## Quellen

- Wettermodell, Variablen und Wettercodes: [Open-Meteo](https://open-meteo.com/en/docs), Wetterdaten unter CC BY 4.0. Quellenhinweis bleibt auf der Wetterseite sichtbar.
- Stadtteile: [Stadt Viersen · Viersenplan](https://www.viersen.de/system/files/2024-07/Leitbild_Viersenplan_Langfassung%20.pdf).
- Sammlung: [Heimatverein Viersen · Skulpturensammlung](https://heimatverein-viersen.de/skulpturen/).
- Kulturorte: [Stadt Viersen · Vierfalt](https://vierfalt-viersen.de/locations/).

Die Stadttexte wurden am 30.10.2026 anhand dieser Quellen zusammengestellt. Es werden keine Termine, Öffnungszeiten oder aktuellen Schlagzeilen behauptet.
