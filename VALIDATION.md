# Prüfung v0.23 · 05.11.2026

- Vollständige Node-Suite: **236/236 bestanden**, einschließlich der abschließenden Kamerafenster-Taktanpassung. Gezielte Ambilight-/Kamera-/Geräte-/Raum-/Show-Prüfungen zuvor **72/72**, zusätzliche LSC-Adapterprüfungen **4/4**. Python: **8/8 Tapo** und **4/4 LSC** bestanden. JavaScript-Syntaxprüfung bestanden.
- Farbauswertung: kräftiger roter Akzent vor schwach blauem Hintergrund, neutrale Bilder, Schwarz, Helligkeitsgrenzen, HSV-Sättigung, Weißabgleich und unabhängige obere/untere Zonen mit synthetischen Pixelrastern geprüft. Einstellungen bleiben zu v0.22 kompatibel und privat gespeichert.
- Echter neuer Swift-Helfer auf dem MacBook kompiliert/signiert, ohne Kamera-/Mikrofonzugriff. Die native JPEG→Raster→Node-Farbpipeline verarbeitet Blau/Schwarz/Rot-Blau-Mischung korrekt. Zusätzliche native Rot-/Grün-/Akzentbilder liefern Ziel-RGB **255/0/0**, **0/255/0** und **255/0/3**. Im Akzentbild war der bisherige Durchschnitt RGB **153/130/161**; der neue Akzent ist nahezu reinrot. Aufgewärmte Auswertungen in Stichproben etwa 252–293 ms; keine Zusage für die vollständige Kamera-/WLAN-/Lampenkette.
- Wiederverbindung: Kamera fehlt/veraltet, Bildformatwechsel, verlorene Lampenbestätigung und spätere Erholung mit kontrollierten Fixtures geprüft. Gewünschter Modus bleibt an; keine alten Frames/Befehle nach Stopp, keine Aus-Schaltung wegen unveränderter Bildinhalte. Bei zwei Zielen bleibt das erreichbare Ziel aktiv. Explizites Ausschalten stellt vorherige Zustände bestmöglich wieder her; manuelle Steuerung hat Vorrang.
- Kamera-Client: endliche JPEGs, wechselnde Revisionen, jeweils nur eine laufende Anfrage, Fehler-/Timeout-Retry, Pausieren im Hintergrund, Zeitversatz und Standbild geprüft. HTTP akzeptiert nur feste Quellen und begrenzte Werte. 190 aufeinanderfolgende Frame-Abrufe verbrauchen nicht das Aktionsbudget; das eigene Bildbudget bleibt begrenzt. Bisheriger MJPEG-Endpunkt und dessen Verbindungsgrenzen weiter geprüft.
- LSC: vollständige VirtualID-/Local-Key-/LAN-Konfiguration erforderlich; öffentliche Ziele werden abgewiesen. Statusprofil muss vor Schreiben bestätigt sein. Schlüssel nur stdin, nicht in argv/env/Status. Persistent-Prozess, getrennte manuelle/Streaming-Steuerung, Reservierung, Rückgabe und Erhalt des vorherigen Zustands über Helfer-Neustart mit Testtransporten geprüft. Python-DPS-/Farbkonvertierung, unbekannte Profile und Wiederherstellung geprüft. TinyTuya 1.20.0 in isolierter Testumgebung installiert, benötigte API ohne Netzwerkverbindung bestätigt.
- **Keine reale LSC-Verbindung bestätigt:** gezielte TCP-Leseprüfungen auf 10.0.10.5 / .40 / .36 ohne Tuya-Antwort; zusätzliche begrenzte passive Erkennung ohne passenden Treffer. Keine Panel-Lichtbefehle, kein öffentlicher IP-Zugriff. Es liegt nur eine VirtualID vor; Local Key und bestätigte Geräte-IP fehlen. Kein Erfolg mit echten Panels behauptet.
- Raum: sechs flache Panels auf dem Lowboard vor der Soundbar, richtige Zahl/Position, unbekannte Farben neutral, eigene Tourstation und endliche Kamerageometrie mit stetigen Übergängen geprüft. Tapo-/WiZ-/Hue-, Journal-, Aufnahme-, Energie-, Editor- und Managementregressionen bleiben in der Suite enthalten.
- Browserprüfung im separaten Demo-Server: Weißabgleich, gespeicherte Auswahl, Zwei-Zonen-Schalter, unterschiedliche Zielfarben, wiederholtes Neuladen mit sichtbarem 1920-Pixel-Demobild und weiter aktivem Schalter. Beide Kamera-Fenster, 30-Sekunden-Rückblick, Raumansicht/Panel-Reihe und Show-Lichtstimmung geprüft. 1440×1000 und 390×844, keine horizontale Überbreite, keine Konsolenwarnungen/-fehler. Keine Prüfung auf echter Fire-/Mac-mini-Hardware behauptet.

- Saubere Update-ZIP aus Positivliste: **172 Dateien**, alle **161 Dateien aus v0.22** weiterhin vorhanden. Frisch entpackte Demo startet und prüft bestehende/neue Routen, Kalibrierung, Weißabgleich, Zweizonenmodus, unabhängige Tapo-Steuerung, manuelle WiZ-/LSC-Priorität, finite JPEGs, geschützte Pfade/CSRF und Neustart-Persistenz der Einstellungen bei ausgeschaltetem Modus. ZIP-CRC, SHA-256 und Bytegleichheit zur sauberen Quellkopie geprüft.

Keine MacBook-Webcam oder Mikrofone geöffnet, keine echten Licht-, Server- oder VM-Aktionen. Originalfoto nur lokal zur Platzierung gelesen; nicht im Paket. ZIP aus Positivliste ohne .env, CA, Schlüssel, echte Medien, Daten/Logs, native Binärdateien oder virtuelle Umgebungen. Ausschließlich bestehende synthetische Demo-Medien sind enthalten.

---

# Prüfung v0.22 · 02.11.2026

- Neue Ambilight-/Show-Prüfungen nach letzten Anpassungen: **24/24 bestanden**. Tapo-Python-Helfertests **8/8 bestanden**. JavaScript-Syntaxprüfung bestanden. Abschließende vollständige Node-Suite: **222/222 bestanden** (vier Testdateien parallel).
- Geprüft: vier konvexe Leinwand-Ecken, Eingabegrenzen, lineare Farbmischung/Glättung, Helligkeitsobergrenze, dunkle Szenen, ausdrücklicher Start, immer ausgeschaltet nach Neustart, private Kalibrierung, gleichzeitige Erkennungsanfragen, Ausfälle und Bildformatwechsel. Nur WiZ reserviert; Tapo und bestehende Präsenzregeln bleiben unabhängig. Manuelle WiZ-Bedienung beendet die Synchronisierung ohne nachträgliches Überschreiben. Ausstehende Bildauswertung kann nach Stopp keinen Farbbefehl mehr senden.
- HTTP-Routen mit bestehendem LAN-/Host-/Origin-/CSRF-Schutz geprüft; keine frei wählbaren Kameraadressen/Lichtziele, Bilddaten oder privaten Datenordner im Status. WiZ-Schnellpfad mit bestätigten UDP-Antworten, Mindestabstand und ohne unzutreffende RGB-Parameter geprüft. Hardwarebefehle wurden dabei simuliert.
- Neuer Swift-Farbhelfer auf dem MacBook kompiliert, ad-hoc signiert und ohne Kamera-/Mikrofonzugriff geprüft. Echte Bildverarbeitung mit synthetischen JPEGs: blaues Auswahlfeld vor weißem Außenbereich bleibt blau, Schwarz bleibt Schwarz, Rot/Blau ergibt den erwarteten linearen Mittelwert. Aufgewärmte JPEG-Auswertung in Stichproben etwa **94–248 ms**; keine Messung der kompletten Hardwarekette.
- Das vom Nutzer bereitgestellte Zimmerfoto wurde offline ausgewertet: Perspektivausschnitt liefert RGB 115/139/166. Die Rechteckerkennung fand wegen der teilweise verdeckten Leinwand keinen brauchbaren Vorschlag. Foto-Vorlage und manuelle Ecken bleiben deshalb ausdrücklich verfügbar; kein automatischer Treffer behauptet. Foto nicht im Paket.
- Browserprüfung ausschließlich mit synthetischer Kamera und simulierten Lichtern: Ein/Aus, Wiederherstellung, gespeicherte Auswahl, Pfeiltasten und Ziehen der Ecken, neue Show-Seiten, Inhalte-Schalter. Desktop 1440×1000 / 1440×1200 und Handy 390×844, keine horizontale Überbreite, keine Konsolenfehler. Neue Seiten: Sonnenzeiten, Systemwerte und Lichtstimmung. Bestehendes Raumkino und bestehende Show-Inhalte bleiben enthalten.
- Eine ältere zeitabhängige Energieprüfung erhielt eine Wartebarriere für den zweiten Wiederanlauf-Messwert. Damit kann ein langsamer HTTP-Abruf keinen bereits zusätzlich berechneten gültigen Messwert als falschen Zwischenstand behandeln. Die Energieberechnung wurde nicht verändert.
- Keine MacBook-Webcam oder Mikrofone geöffnet, keine echten Lampen-, Server- oder VM-Aktionen. Der tatsächliche Logitech→Mac mini→WiZ-Takt, Weißabgleich und WLAN-Reaktion müssen am Zielgerät beurteilt werden; kein latenzfreier Betrieb behauptet.

- Frisch entpackte ZIP erfolgreich gestartet: bestehende Seiten, neue Show-Abschnitte, Kalibrierung, WiZ-Synchronisierung, unabhängige Tapo-Steuerung, manuelle WiZ-Priorität, Aus-Schalter, geschützte private Pfade und CSRF. Nach Neustart bleibt die Kalibrierung erhalten und Ambilight aus. Bestehende 151 Paketdateien bleiben vorhanden; insgesamt 161 freigegebene Dateien, bytegleich mit der sauberen Quellkopie, ZIP-CRC und SHA-256 geprüft.

Die ZIP enthält weder .env noch CA, private Bilder, Aufnahmen, Datenordner, Logs, native Binärdateien oder Python-Umgebung. Bestehende synthetische Demo-Medien bleiben enthalten. Auf dem Mac mini den zusätzlichen Helfer mit `npm run ambilight:setup` bauen.

---

# Prüfung v0.21 · 30.10.2026

- Vollständige Node-Testsuite: **207/207 bestanden** (bestehende Funktionen und neue Show-/Journaltests).
- Nach abschließender Fehlerbehandlung: fokussierte Show-, Raum-, Journal- und Aufnahmeprüfung **36/36 bestanden**.
- Bestehende Python-/Tapo-Helfertests: **8/8 bestanden**; keine echten Lampen angesprochen.
- JavaScript-Syntaxprüfung für server/, public/ und scripts/ bestanden.
- Echter lesender Open-Meteo-Abruf für Viersen erfolgreich: gültiger Modellstand und sechs Stunden Vorhersage. Demo und ausgeschaltetes Wetter werden separat ohne ausgehendes Netz getestet.
- Browserprüfung im isolierten Demo-Server: Raumfahrt, Wetter, Raumüberblick, Stadtgeschichten, Wechsel per Leiste/Tastatur, Pausieren, Einstellungen und Persistenz, mobiles Journal und Aufzeichnungsschalter. Geprüfte Größen: 1440×900, 1280×800, 390×844, 375×667 und 320×568. Kompakte Wetterdarstellung verhindert Überlagerung mit dem festen Fußbereich.
- Journal-Schalter mit laufendem Ereignis und Recorder-Stopp, Neustart-Persistenz, serverseitigem Opt-out, ungültigen Payloads, Origin/CSRF-Schutz, Dateirechte-/Speicherfehlern und fortgesetzter 48-Stunden-Bereinigung geprüft.
- Native Swift-Helfer sind gegenüber v0.20 unverändert. Es wurden auf dem MacBook keine Kamera, kein Mikrofon, keine echten Lichtaktionen und keine Hardware-/VM-Aktionen gestartet. Endgültige Hardwareprüfung erfolgt mit deiner bestehenden Konfiguration auf dem Mac mini.

Die ZIP enthält keine .env, Proxmox-CA, privaten Bilder/Töne, Datenordner, Logs, Python-Umgebung oder native Helfer. Nur die seit v0.20 vorhandenen synthetischen Demo-Bilder/-Clips sind enthalten. Für die echten Aufnahmen und UIDs gilt weiterhin die Anleitung für den Mac mini.

---

# Validierung v0.20 · 26.10.2026

- Vollständiger abschließender Node-Testlauf **198/198 bestanden**, Tapo-Python-Helfertests **8/8 bestanden**. Gezielte Journal-/Aufnahme-/Kamera-Prüfungen **25/25 bestanden**. JavaScript-Syntax geprüft. Bestehende Server-, Proxmox-, Energie-, Editor-, Katalog- und Raumprüfungen bleiben enthalten.
- Aufnahme: feste 48 Stunden unabhängig von altem 30-Tage-Wert, eigenständiges Videobudget, gespeicherte und sortierte MP4-Abschnitte, frühere Fotoeinträge ohne erfundene Videos migriert. Alte Startbilder und einzelne alte Clips eines kürzlich beendeten Ereignisses werden ebenfalls entfernt.
- Ereignislöschung: Startbilder, Clips, Metadaten und laufende Aufnahme entfernt; kein sofortiges Wiederanlegen während derselben Anwesenheit. Vorgemerkte Dateibereinigung überlebt Neustarts. Deaktiviertes Video startet keinen Helfer und lässt Fotojournal verfügbar.
- HTTP: echte Video-Range-/HEAD- und Suffix-Anfragen einschließlich Safari-typischem bytes=0-1-Probezugriff; ungültige Bereiche 416. Video und Löschen mit bestehendem LAN-/Host-/Origin-/CSRF-/CSP-Schutz, keine privaten Datenordner statisch erreichbar.
- Nativer macOS-Aufnahmehelfer kompiliert und ad-hoc signiert, Signaturprüfung und Selbsttest ohne Capture erfolgreich. Eine synthetische Quelle wurde durch die echte Node→Native→Journal-Pipeline verarbeitet: **21 Videoframes, 4,408 Sekunden, eine Videospur, keine Tonspur**, Modus 600, letzter Clip beim Beenden finalisiert und Schreibsperre anschließend freigegeben. Kein Webcam-/Mikrofonzugriff dabei.
- Separater synthetischer Encoder-Test mit zwei JPEG-Perspektiven und erzeugtem Sinuston: erster Clip **8,000 Sekunden, eine Video- und eine AAC-Tonspur**, erfolgreicher Wechsel in den zweiten Clip. Der private Demo-MP4-Asset wurde daraus erzeugt; keine echten Bilder oder Mikrofonaufnahmen. USB-/Logitech-Ton auf dem tatsächlichen Mac mini bleibt dort zu prüfen. Ton-Zeitstempel werden vom Capture-Session-Takt in den Host-Takt umgerechnet.
- Browser-QA: MP4-Abspielen mit 1280 × 512 Pixeln, automatische Fortsetzung über mehrere Clips, Vorschau, Perspektivvergrößerung, Spulen und stummer Audio-Umschalter. Mobile Liste→Detail→Zurück, Löschbestätigung öffnen/abbrechen und sichtbare Zeitangaben. Größen 320 × 740, 390 × 844, 1024 × 768 und 1440 × 1000: keine horizontale Überbreite im Journal. Präsenz-/Journal-Schaltflächen auf dem Handy jeweils 44 Pixel hoch und ohne Überlappung. Keine Prüfung auf echter Fire-Hardware behauptet.
- ZIP aus Positivliste mit sauberer Quellkopie. Frisch entpackte Demo: neue Version, Routen, echte MP4-Bytes und Range-Playback, Ereignisende, Neustart-Erhalt der Medien, geschützte Löschroute und vollständige Entfernung des Testereignisses geprüft. Keine Zugangsdaten, echten Medien, Laufzeitdaten, CA, virtuellen Umgebungen oder nativen Binärdateien enthalten. Die zwei Demo-JPEGs und eine Demo-MP4 sind ausschließlich synthetisch.

---

# Validierung v0.19 · 26.10.2026

- Vollständiger Node-Testlauf **189/189 bestanden**, Python-Helfertests **8/8 bestanden**. Nach letzten Journal-/Vorschaukorrekturen gezielt **29/29** Präsenz-/Journal-/Kamera-Prüfungen, nach Ergänzung der unabhängigen Bereinigung **10/10** Journalprüfungen. JavaScript-Syntax erfolgreich geprüft.
- Journal: bestätigter Beginn, nur ein Bildpaar pro Phase, getrennte Zeitpunkte, kurzfristiges Nachholen einer fehlenden Perspektive, Größen-/Frische-/JPEG-Prüfung, kurze Lücken zusammenfassen, Ende ohne zusätzliche Abwesenheits-Nachlaufzeit. Lichtpause und reine Beobachtung beeinflussen die Aufzeichnung nicht; Geräusche allein starten keine Sitzung.
- Störungen: unsichere Bilder sind keine sichere Abwesenheit, lange Sichtungslücken und ausgelassene Prüfungen unterbrechen, Neustart/Shutdown/rückwärts laufende Uhr bleiben markiert. Fehlende Bilder bei frühen Unterbrechungen bleiben nicht unbegrenzt „ausstehend“.
- Speicherung: atomare Dateien, Modus 700/600, einzelne Schreibinstanz, Schreibfehler sichtbar, beschädigter Index wird nicht überschrieben, Symlink-Ziele abgewiesen. Zeit-/Anzahl-/Bildbudgetgrenzen löschen nur eigene alte Einträge. Bildquota zusätzlich mit großen synthetischen JPEG-Fixtures geprüft.
- HTTP: registrierte UUID/Kamera-Bildpfade, no-store/private, same-origin-Ressourcenregel, fremde Ursprünge und Hosts abgelehnt, beliebige Pfade/Parameter und Zugriff auf data/ oder private Quelldateien gesperrt. Bestehende LAN-/CSRF-/CSP-Schutzregeln bleiben erhalten.
- Browser-QA ausschließlich mit synthetischen Kameraillustrationen: Journal öffnen/schließen, laufende Dauer, automatisch beendeter Aufenthalt nach Demo-Abwesenheit, beide geladenen Bilder, Datumsfilter und leerer Tag, Wechsel aus Präsenzfenster. Layouts 1440 × 900, 1024 × 768 und 390 × 844; keine horizontale Überbreite im Journal, keine Konsolenfehler. Hintergrund-Vorschau pausiert hinter Dialogen; Vorschauen berücksichtigen den Bereich der Devices-Überschrift.
- USB-Helfer mit aktualisiertem macOS-Hinweis erfolgreich kompiliert und signiert; Codesign-Verifikation und Selbsttest ohne Capture bestanden. **Keine MacBook-Webcam und kein MacBook-Mikrofon geöffnet; keine echten Kamerabilder für dieses Update gespeichert oder echte Lichtbefehle gesendet.** Reale positive Anwesenheit und beide Kameraperspektiven sind nach dem Kopieren auf dem Mac mini zu prüfen.
- Saubere ZIP aus Positivliste, bytegleich mit Quellkopie. Frisch entpackte Demo prüft neue Journal-/JPEG-Routen, dauerhafte Dateien, Statusübergang, bisherigen Live-/30-Sekunden-Rückblick, CSRF und Neustart-Erhalt der Bilder. Keine .env, CA, Originalfotos, echten Kamerabilder, Laufzeitjournale, Logs, Binärdateien oder virtuellen Umgebungen. Die beiden Demo-JPEGs sind ausdrücklich synthetisch.

---

# Validierung v0.18 · 26.10.2026

- Vollständiger Node-Testlauf **179/179 bestanden**, Tapo-Python-Tests **8/8 bestanden**. Abschließende Kamera-/Raumprüfungen **20/20**, Kamera-Puffer-/HTTP-Prüfungen nach Ergänzung der Verbindungsgrenze **6/6**. JavaScript-Syntax erfolgreich geprüft.
- Bildpuffer: 30-Sekunden-Ablauf, Zeitpunktauswahl, fehlende Historie, JPEG-Header-/Größenprüfung, ungültige Zeitwerte und Speichergrenze mit angepasster Puffer-Bildrate. Kein Aufblasen einer Lücke zu vermeintlich vorhandenem Video.
- Gemeinsame Quelle: je ein Tablet-Stream und ein USB-Prozess versorgen Liveansicht, Rückblick und Personenerkennung. Mehrfachstart erzeugt keine weitere Quelle. Veraltete Bilder werden nicht als Live ausgegeben; Schließen leert Puffer und beendet Quellen.
- HTTP: feste Kamera-IDs und Parameter, JPEG-/Multipart-Antworten, no-store/private und same-origin-Ressourcenregel, fremde Ursprünge abgelehnt, abgelaufene Bilder 410, maximal vier Streams pro IP / zwölf insgesamt. Serverende beendet auch offene Zuschauer. Die bestehenden LAN-/Host-/CSRF-/CSP-Grenzen bleiben erhalten.
- Native USB-Erweiterung mit bis zu acht angeforderten Bildern/s erfolgreich auf dem MacBook kompiliert und signiert, Integritätsprüfung und Selbsttest ohne Capture erfolgreich. **Keine MacBook-Webcam und kein MacBook-Mikrofon geöffnet oder freigegeben.** Die tatsächliche Logitech-Bildrate und Freigabe gehören auf den Mac mini.
- Echter Tablet-Test: acht JPEGs mit 640 × 480 Pixeln, zusammen 246246 Bytes, in etwa 870 ms aus dem laufenden MJPEG-Empfang verarbeitet. Quelle danach geschlossen. Keine Bilddateien, keine Tonaufnahme, keine Lichtbefehle. Dies ist ein kurzer Empfangstest, keine Garantie für Bildrate oder Langzeitbetrieb.
- Browserprüfung mit eindeutig beschrifteten synthetischen Kameraillustrationen: Kamera-Geräteauswahl, zwei schwebende Vorschauen, Öffnen/Schließen, Live, −30 s, Zeitregler per Tastatur, Pause, Quellenwechsel und responsives Layout. Handybreite 390 px: keine Überbreite, geladenes JPEG sichtbar. Große Ansicht und Raumfokus weiterhin verfügbar. Keine Prüfung auf dem tatsächlichen Fire-Tablet behauptet.
- Kamera-Vorschau und die bestehende reine Raumkino-Ansicht bleiben getrennt. Raumgeometrie erhält reale Kameragehäuse bzw. Tablet-Linse mit Ankern; Lichtgeräte und sämtliche bisherigen Server-/Energie-/Datei-/Editorfunktionen bleiben enthalten.
- Saubere ZIP aus Positivliste, bytegleich mit der bereitgestellten Quellkopie, anschließend frisch entpackte Demo mit Bild-/Stream-/Rückblick-Routen und vorhandenen Geräte-/Schutzfunktionen geprüft. Keine .env, CA, Originalfotos, echten Kamerabilder, Datenjournale, Logs, Umgebungen oder nativen Binärdateien. Zwei private JPEG-Assets sind ausschließlich programmatisch erzeugte und im Motiv beschriftete DEMO-Illustrationen.

---

# Validierung v0.17 · 25.10.2026

- Vollständiger Node-Testlauf **173/173 bestanden**, abschließende Präsenz-/USB-/Audio-Prüfungen **25/25**, nach der letzten Innenwand-Korrektur Raum-/Raumkino-Prüfungen **14/14**. Unveränderter Tapo-Python-Helfer **8/8 bestanden**. JavaScript-Syntax erfolgreich geprüft.
- Gemessene Architektur: 320 × 360 cm, Kniestock 110 cm, Bett 200 × 100 cm quer. Möbelpositionen, Schreibtischhöhe 74 cm, niedriges Regal über Monitoren, drei Bettkästen, breiter Schrank; begrenzte endliche Grafikpuffer. Innenwand erscheint von innen, gibt die äußere Übersicht frei. Kamerafahrt weiterhin stetig in Position und Geschwindigkeit, einschließlich Schleifengrenze.
- Native Vision-Erweiterung, Audio- und USB-Helfer auf dem MacBook kompiliert; ad-hoc signierte Audio-/USB-App-Bundles erfolgreich verifiziert. Beide Helfer im Selbsttest ohne Capture erfolgreich gestartet. **Kein MacBook-Mikrofon und keine MacBook-Webcam geöffnet oder freigegeben.** Native Binärdateien werden nicht ausgeliefert, sondern auf dem Mac mini gebaut.
- Erneuter echter Tablet-Test vom MacBook ohne Lichtbefehle: drei JPEGs mit dem erweiterten Vision-Helfer verarbeitet, etwa 2805 / 848 / 958 ms einschließlich Empfang; jeweils 0 sichere Personensignale, etwa 21 % Bildhelligkeit und 16 % Kontrast. Bilder nur im RAM. Das erste Bild lag beim Start der nativen Auswertung deutlich langsamer; keine 1-Hz-Garantie. Ein positiver Test mit einer Person im Sichtfeld gehört auf den Mac mini.
- USB-Fusion mit simulierten Frames geprüft: eine positive Perspektive genügt; gültige Abwesenheit erfordert beide Kameras; dunkle, fehlende, eingefrorene und überalterte Bilder können keine Abwesenheit beweisen. Positives USB-Signal schaltet im Fixture ein; Ausfall bei leerem Tablet lässt das Licht unverändert. Kein doppelter Personen-Nebel derselben Sichtung; stärkere Perspektive liefert grobe Position. Die echte Logitech am Mac mini wurde nicht hardwareseitig geprüft.
- Audio-Fixtures prüfen Grundpegel, stationäres Lüfter-/Musiksignal, mehrere getrennte Ereignisse, Eingabegrenzen, veraltete Werte, feste Prozessargumente, fehlende Berechtigung und Prozessende. Ton allein erzeugt keine Anwesenheit oder Einschaltaktion. Unterstützung jüngster Sichtungen endet spätestens nach 45 Sekunden, ohne erfundene Raumposition. Kameraausfälle bleiben unbekannt. Tatsächlicher Mac-mini-Eingang und Berechtigung vor Ort prüfen.
- Browserprüfung mit ausdrücklich gekennzeichneten Demodaten: neue Raumproportionen und Detailfahrt auf großer Anzeige und Handyformat, große Uhr/Präsenz, Geräteansicht/Präsenzdialog; keine neuen Browserwarnungen. Die Fire-Hardware selbst wurde nicht geprüft.
- LAN-/Host-/Origin-/CSRF-/CSP-Grenzen bestehen fort. Kamera-/Audio-Geräteauswahl bleibt serverseitig, keine Browserfreigabe oder neue Netzwerkports. Demo öffnet niemals Kamera/Mikrofon. Bestehende Server-, Proxmox-, Energie-, Dateien-/Editor- und Lichtfunktionen bleiben enthalten.
- ZIP aus Positivliste erstellt und bytegleich mit der sauberen Quellkopie geprüft. Frisch entpackte Demo mit UI-Routen, privaten Ausschlüssen, Geräteaktionen, Schutzregeln und erweitertem Präsenzstatus geprüft. Keine .env, CA, Originalfotos, Laufzeitdaten, Logs, Aufnahmen, Python-Umgebungen oder nativen Binärdateien enthalten.

---

# Validierung v0.16 · 25.10.2026

- Vollständiger Node-Testlauf: **161/161 bestanden**. Abschließende Raum-/Raumkino-Prüfungen: **14/14 bestanden**. Tapo-Python-Helfer **8/8 bestanden**. JavaScript-Syntaxprüfung erfolgreich.
- Kamerafahrt: endliche Geometrie auf Hoch-/Querformaten, Besuch aller drei Lichtgeräte, stetige Position UND Geschwindigkeit an jedem Übergang und an der Schleifengrenze; keine separaten Zwischenhalte.
- Personen-Nebel: begrenzte anonyme Rechtecke, Links-/Rechts- und Spiegelungskonfiguration, geschätzte Distanz aus scheinbarer Oberkörpergröße, begrenzter Raum, keine ungeprüften Zusatzfelder; Ausblendung bei fehlender, unklarer oder veralteter Präsenz. Frische Positionen nur nach bestätigter Person.
- Gemeinsamer Renderer: Nebel stellt Tiefen-/Blendzustand wieder her und gibt Ressourcen frei. Die bisherige Raumkamera und die Datei-Galaxie behalten ihr Verhalten. Auch bei pausierter Kamerafahrt werden neue Positionsdaten sichtbar.
- Neue Route `/room` und Module verwenden weiterhin LAN-/Host-/Origin-/CSP-Schutz. Keine Kameraadresse, Passwörter oder privaten Helferdateien im Browser. Die Anzeige selbst sendet keine Lichtbefehle und beeinflusst keine manuelle Vorrangpause.
- Neue Bildrate: standardmäßig 1000 ms; keine parallele Erkennung. Die bestehenden Tests für Lichtaktionen, Abwesenheit, Ausfälle und manuelle Bedienung bleiben erfolgreich.
- Native Apple-Vision-Erweiterung auf dem **MacBook** erfolgreich kompiliert. Vier aktuelle echte Tablet-Bilder mit dem neuen Helfer verarbeitet: 971, 417, 390 und 462 ms für Empfang plus Auswertung. Zusätzlich zehn aufeinanderfolgende aktuelle Bilder über den vollständigen Präsenzdienst im reinen Beobachtungsmodus geprüft: keine Stream-, Erkennungs- oder Standbildfehler. Keine Bilder gespeichert, keine echten Lichtbefehle gesendet. Alle Auswertungen meldeten kein Personensignal. **Eine echte Personenposition bzw. deren Genauigkeit wurde daher nicht bestätigt.** Der Nebel und seine räumliche Zuordnung wurden mit ausdrücklich simulierten Demodaten geprüft; Kamerakalibrierung und positiver Personentest gehören auf den Mac mini.
- Browser-QA auf dem MacBook: große und schmale Ansichten, automatisches Ausblenden der Bedienung, Pause/Weiterfahrt, Uhr unabhängig von Bewegung, Kamera-unbekannt-Anzeige, Einstieg aus Devices und Browser-Zurück/Vorwärts. Breiten 1440, 768, 390, 320 sowie schmales Querformat; keine horizontale Überbreite am neuen Einstieg. Keine Prüfung auf der tatsächlichen Fire-Hardware behauptet.
- ZIP aus Positivliste, frische entpackte Demo-Kopie geprüft. Keine .env, CA, Originalfotos, Bildarchive, Logs, Datenverzeichnisse, virtuelle Python-Umgebung oder native Binärdateien enthalten. Native Einrichtung erfolgt auf dem Zielgerät. Port 3100 und die Nutzerinstallation werden nicht verändert.

---

# Validierung v0.15 · 25.10.2026

- Vollständiger Node-Testlauf: **152/152 bestanden**. Abschließende Präsenz-/Raumtests nach kleinen Statuskorrekturen: **19/19 bestanden**. Unveränderter Tapo-Helfer: **8/8 Python-Tests bestanden**. JavaScript-Syntaxprüfung erfolgreich.
- Neue Verhaltensprüfungen: bestätigte Anwesenheit → ein, durchgehende Abwesenheit → dimmen/aus, Rückkehr → Helligkeit zurück; manuelle Vorrangpause, veraltete/in-flight Zustände, Abbruch bei Kameraausfall/unklarem/dunklem/eingefrorenem Bild, Fehler ohne automatische Schreibwiederholung, deaktivierte Aktionen, Hintergrund-Lebenszyklus, langsames/offline Tapo blockiert WiZ nicht vor dessen Aktion.
- Kameraadapter: begrenzte fragmentierte JPEG/MJPEG-Antworten, HTTP503/Redirect/HTML/Übergröße abgewiesen, Hilfsprozess nur mit Bilddaten auf stdin, keine Rückgabe unbekannter Felder. Präsenz-API mit LAN-/Host-/Origin-/CSRF-Schutz; keine frei eingespeisten Erkennungen, Ziele oder URLs aus dem Browser.
- Native Apple-Vision-Helfer auf dem **MacBook** erfolgreich kompiliert. Drei neue Zimmerfotos wurden ohne Personensignal ausgewertet; ungültiges Bild wurde abgewiesen. Originalfotos und kompiliertes Programm sind nicht im Paket.
- Nach der Kamerakorrektur des Nutzers: `presence:check` empfing ein vollständiges Bild vom echten Tablet. Danach vier weitere aufeinanderfolgende Bilder über die vollständige Erkennungskette im **reinen Beobachtungsmodus** geprüft. Alle vier meldeten kein Personensignal, keine Kamera-/Helferfehler und ausreichende Bildhelligkeit. Frames nur im Arbeitsspeicher, keine Bilddateien oder Aufnahme. **Kein positiver Personentest und keine echten Lichtaktionen mit der neuen Automatik auf dem Mac mini behauptet.** Dort abschließend mit Person im Sichtfeld prüfen.
- Im Browser auf dem MacBook mit ausschließlich Demolichtern: Pause/Fortsetzen, gültige Abwesenheit und Aktionsjournal mit Dimmen/Ausschalten beider Geräte geprüft. Zimmerproportionen und Smartphone-Ansicht visuell kontrolliert; Kamera-, Energie-, Datei-, Editor- und Serverfunktionen bleiben separat.
- ZIP aus Positivliste: keine .env, Zugangsdaten, CA, privaten Fotos, Laufzeitdaten, Logs, Python-Umgebung oder nativen Binärdateien. Skripte bleiben ausführbar. Frisch entpackte Demo-Kopie prüft Version, Routen, Präsenz-/Licht-API und Zugriffsschutz. Benutzerinstanz auf Port 3100 bleibt unberührt.

---

# Validierung v0.14 · 2026-10-25

## Automatische Prüfung

- **139/139 Node-Tests bestanden**, einschließlich der bisherigen Geräte-, Sicherheits-, Energie-, Editor-, Katalog- und Kameraflugregressionen. **8/8 Python-Helfertests bestanden**. JavaScript-Syntaxprüfung erfolgreich; zuletzt geänderte Module zusätzlich geprüft.
- Fünf neue Raumtests prüfen die erkennbaren Architektur-/Möbelobjekte, begrenzte endliche Grafikpuffer, bestätigte Lichtfarben und neutrale unbekannte/ausgeschaltete Zustände, ausblendbare Decke bei Erhalt aller drei Geräte, den bisherigen Kosmos und den Erhalt der Kamera anderer Kapitel. Der Raum-Renderer gibt den Grafikzustand und seine Ressourcen wieder frei.
- Nach dem letzten grafischen Feinschliff die fünf Raumtests erneut erfolgreich ausgeführt.
- Geräteadapter, Konfiguration/Zugangsdatenbehandlung, Tapo-Helfer und dessen Paketversionen, Energie-, Telemetrie- und Editor-Backend sowie Datei-Renderer, Ordneräste und Kameraflug sind bytegleich mit v0.13.1. Keine neue Hardware-Schreibaktion für dieses Darstellungsupdate ausgeführt.

## Browserprüfung

- Nur simulierte Demolichter: Devices öffnen, Farbe anwenden, zwischen Zimmer und Kosmos wechseln, Perspektive/Draufsicht, Wolkendecke ein-/ausblenden und Raumfokus bedient. Lichtlabel im großen Modell öffnet wieder die Lichtbedienung.
- Datei-Atlas nach dem Raumwechsel aufgerufen und zurückgekehrt; Katalog und Beschriftungen verfügbar. Konsole der geprüften Ansicht ohne JavaScript-/WebGL-Fehler.
- Viewports 1440×900, 768×1024, 390×844 und 320×740 geprüft; keine horizontale Seitenüberbreite in den gemessenen schmalen Ansichten. Am Handy kompaktes Modell und große Raumansicht bedient. Dies ersetzt keinen Test auf echtem iOS-/Fire-Tablet.
- Modell ist eine Interpretation der sechs Nutzerfotos mit geschätzten Proportionen. Die Originalfotos, darin abgebildete Personen und private Bildschirminhalte werden nicht als Web-Assets oder Modellpersonen übernommen. Screenshots zeigen ausschließlich das erzeugte Modell mit simulierten Lichtzuständen.

## Kamera und Paket

- Gemeldeten WallPanel-Endpunkt 10.0.10.33:2971/camera/stream lesend geprüft. Beim ersten Test war der TCP-Port nicht erreichbar; beim späteren Test antwortete er mit HTTP 503 statt eines MJPEG-Streams. Kein Kamerabild abgerufen oder gespeichert. Anleitung für den integrierten MJPEG-Stream und kostenlose Alternative in CAMERA.md. Keine Personenerkennung oder kameragesteuerte Abschaltung in diesem Update implementiert oder aktiviert.
- ZIP aus Positivliste, ohne .env, Zugangsdaten, Zertifikate, Fotos, Kameraaufnahmen, Laufzeitdaten, Logs, node_modules oder .venv-tapo. Archivintegrität, Quellgleichheit und ausführbare Startdateien werden vor Auslieferung geprüft.
- Frisch entpackte Demo-Kopie prüft Version, bestehende Einstiege, neue Grafikmodule, Licht-API und gesperrte private Dateien. Die Benutzerinstanz auf Port 3100 bleibt unverändert.

---

# Validierung v0.13.1 · 2026-10-25

## Reale Geräte und Fehlerursachen

- WiZ unter 10.0.10.19: Ausgangszustand Rot, 4 %, eingeschaltet. Den ursprünglichen RGB-Befehl mit temp=0 reproduziert: -32602 / Invalid params. Minimaler RGB-/Helligkeitsbefehl akzeptiert und durch getPilot bestätigt. Farbe und reine Helligkeit zusätzlich über die Browser-UI/API geändert; Ausgangswerte anschließend wiederhergestellt und separat ausgelesen.
- Eine einzelne verlorene WiZ-Statusantwort nach akzeptierter Änderung beobachtet. Leseabfragen werden deshalb bei einem Timeout einmal begrenzt wiederholt. Schreibbefehle werden niemals automatisch wiederholt. Regression prüft genau diesen Unterschied.
- Tapo L530E(EU) unter 10.0.10.39 meldet TPAP. Bisheriger python-kasa-Adapter scheiterte mit UnsupportedDeviceError vor der Anmeldung. Neuer Adapter tapo 0.12.0 authentifiziert erfolgreich. Reale Farbe, Helligkeit, Weißtemperatur und bestätigtes Zurückstellen auf Rot / 100 % geprüft.
- Browser mit echten Lampen: WiZ-Helligkeit/Farbentwurf anwenden, Tapo-Helligkeit/Weißlicht anwenden, reine Helligkeitsänderung im Weißmodus und Rückkehr zum Ausgangszustand geprüft. Kontroll-API verwendet weiterhin Origin, CSRF, Schreibfreigabe und Audit. Der vorübergehende QA-Server simuliert nur die unveränderten R720-/PVE-Daten und greift nicht auf diese Server oder das persönliche Home-Inventar zu.
- Zugangsdaten ausschließlich aus dem Nutzerauftrag im Arbeitsspeicher und per stdin zum lokalen Testprozess/Helfer übergeben. Nicht in Quellcode, .env, Befehlsargumente, Screenshots, Aktionsprotokolle oder ZIP geschrieben. Kein Tapo-Sicherheitsmodus verändert.

## Regression, Einrichtung und Paket

- Vollständiger Node-Testlauf: **134/134 bestanden**. **8/8 Python-Tests bestanden**. JavaScript-Syntaxprüfung erfolgreich.
- Zusätzliche Prüfungen für exakte gültige WiZ-RGB-Parameter, lesende UDP-Wiederholung ohne Schreibwiederholung, Rückzug bei abgelehnter Anmeldung und typisierte Tapo-Einzelanfragen samt anschließendem Statusabruf. Helfertests prüfen Farbe, Weißtemperatur, Helligkeit ohne Moduswechsel, unbekannte Werte und bereinigte Fehler für Anmeldung, Sperre und Handshake.
- Setup-Skript im neuen Projekt erfolgreich ausgeführt: tapo==0.12.0 und tzdata==2026.5 aus festen PyPI-Versionen. Binärpakete für Apple Silicon und Intel vorhanden; kein unversionierter Fork und kein Compiler erforderlich. Bestehende .env-Variablen bleiben gültig; Einrichtung nach diesem Update erneut ausführen.
- Die übrigen Server-, Energie-, Editor-, Navigations- und Grafikfunktionen bleiben gegenüber v0.13 unverändert; Versionsanzeigen wurden aktualisiert. Im Frontend betrifft die Korrektur nur das Versenden reiner Helligkeitsänderungen und die zugehörige Beschriftung.
- ZIP aus Positivliste; keine privaten Konfigurationen, Zugangsdaten, Zertifikate, Laufzeitdaten, Python-Umgebung oder Logs. Archivintegrität, Dateiinhalte und ausführbare .command-Dateien werden vor Übergabe geprüft. Eine frisch entpackte Demo-Kopie prüft Version, Licht-API und Schutzregeln.

---

# Validierung v0.13 · 2026-10-25

## Automatische Prüfung

- **131/131 Node-Tests bestanden**, einschließlich aller bisherigen Energie-, Sicherheits-, Katalog-, Editor- und Flugregressionen. `npm run check` erfolgreich. Nach dem letzten rein grafischen Feinschliff wurden die 16 Devices-Tests und die Syntaxprüfung erneut erfolgreich ausgeführt.
- **5/5 Python-Helfertests bestanden**: simulierte Geräte, Farben/Weißtemperatur, typisierte Aktionen, Authentifizierungsfehler und abgewiesene öffentliche IP. Keine echten Zugangsdaten verwendet.
- Neue Prüfungen für private feste Ziele, begrenzte UDP-Anfragen, Antwortquelle/Port/Methode/ID, Cache und parallele Abrufe, fehlende Einrichtung, Schreibfreigabe, Sperren/Abkühlzeit, erforderliches Audit vor dem Schreiben, Statusbestätigung danach, Origin/CSRF/Schemaprüfung, verspätete Pollantworten und ausschließlich simulierte Demo-Transporte.
- Der optionale Tapo-Helfer wurde mit Python 3.14 in einer frischen isolierten Umgebung installiert. Python-kasa 0.11.0.1 und die verwendeten API-Signaturen geprüft. Die getesteten Paketversionen sind festgehalten; diese lokale Umgebung wird nicht mitgeliefert.
- Energie-/Telemetry-/Provider- und Editor-Backend sowie Kamera-Flug, Ordneräste und Editor-Frontend sind bytegleich mit v0.12.2. Die bisherigen moderaten Dateinamen-Größen bleiben erhalten.

## Browser und Geräte

- Demomodus: Devices öffnen, WiZ wählen, Farbentwurf anwenden, Ein/Aus und deaktivierte Regler bei ausgeschaltetem Licht geprüft. Tapo-Helligkeit und Weißtemperatur angewendet und bestätigten Rückgabestatus angezeigt. Hue bleibt unbekannt, ohne Steuerelemente.
- Datei-Atlas aufgerufen und zurück zu Devices gewechselt; Kategorie auch mit Leertaste auf der fokussierten Schaltfläche bedient, ohne versehentlich die Szene zu pausieren.
- WebGL-Ansicht bei 1440×900, 768×1024, 390×844 und 320×740 geprüft. Keine horizontale Seitenüberbreite. Mobile Tapo-Konsole bis zum Weißlicht-Regler gescrollt; alle Regler erreichbar. Farbpunkte haben vergrößerte Bedienflächen. Keine JavaScript-/WebGL-Warnungen oder Fehler in der geprüften Browserkonsole.
- Screenshots zeigen ausdrücklich simulierte Demolichter. Kein Test auf echter iPhone-/iPad-Hardware.
- **Realer WiZ-Lesetest erfolgreich**: getPilot und getSystemConfig von 10.0.10.19. Gemeldet wurden eingeschaltet, Rot und 4 % Helligkeit; das Modell meldet keine native Weißtemperatur. Keine Lichtaktion an echten Geräten gesendet.
- **Tapo nicht mit echten Kontozugangsdaten geprüft.** Lokale Einrichtung und ein anschließender Verbindungstest durch den Nutzer sind erforderlich. Hue ist laut Nutzer nur per Bluetooth angebunden; dafür ist in dieser Version kein Adapter implementiert.

## Paketprüfung

Archivintegrität, jeder enthaltene Dateiinhalt und ausführbare Startskripte werden vor Auslieferung geprüft. Das Archiv entsteht ausschließlich aus einer Positivliste. Keine .env, CA, Secret-Dateien, services.json, privaten Inventare, Energie-/Betriebsdaten, Logs, node_modules oder .venv-tapo enthalten.

Eine frische entpackte Kopie wird separat im Demomodus gestartet und auf Version, Browsermodule, alle drei Lichtobjekte, bestätigte Demo-Aktionen und gesperrte private Dateien geprüft. Die Benutzerinstanz auf Port 3100 bleibt unverändert.

---

# Validierung v0.12.2 · 2026-10-20

- Acht Live-/Platzierungsregressionen erfolgreich; `npm run check` prüft alle Browser-, Server- und Skriptmodule erfolgreich. Die vollständige unveränderte Funktionsbasis war in v0.12.1 mit 115 Tests geprüft; für diese Größenkorrektur wurde kein vollständiger erneuter Lauf behauptet.
- Browser mit Demodaten: normale Datei-Galaxie bei 1920×1080 geprüft. Gemessene Schriftgröße 13,056 px, ausgewählt 14,208 px; wesentlich kleinere Namensfelder und normales Schriftgewicht. Keine JavaScript-/WebGL-Fehler in der Konsole.
- Die Änderung betrifft Beschriftungsstile, Versionsanzeige und Dokumentation. Gemessene Platzierung, Katalog, Story-Infos, Kameraflug, Editor, Gerätefunktionen und Schutzregeln bleiben erhalten.
- ZIP mit Quellvergleich, Archivintegrität, ausführbaren Startdateien und privaten Ausschlüssen geprüft. Keine .env, Zugangsdaten, CA oder Laufzeitdaten enthalten.

---

# Validierung v0.12.1 · 2026-10-20

- **115/115 Tests bestanden**, JavaScript-Syntaxprüfung erfolgreich. Nach der abschließenden Platzierungskorrektur wurden die acht Live-Tests und das veränderte Browsermodul erneut erfolgreich geprüft.
- Zusätzliche Regressionen für große gemessene Textrechtecke, Überlagerungen, Bildschirmränder und gleichbleibende Schriftgröße auf kleinen Viewports.
- Browser mit ausschließlich Demodaten: normale Galaxie und aufgefächerter Documents-Ordner bedient. Namen bei 1920×1080 gemessen: 25,92 px normal, 30,72 px ausgewählt. Auf dem Handy 16/19 px. Alle Dateisterne bleiben im Grafikpuffer; große Namen werden bei Platzmangel priorisiert, ohne die Schrift zu verkleinern.
- Platzierung hält Abstand zu anderen Namen und zentralen Atlasanzeigen; auf schmalen Bildschirmen sind auch die eingeblendeten Informationsspalten reserviert. Ein Stern bleibt direkt anklickbar und über die vollständige Dateiliste erreichbar, auch wenn sein Name gerade keinen freien Platz findet. Keine Änderung am Katalog oder an Geräterecht-/Editor-/Energiefunktionen.
- Browserkonsole der geprüften Ansicht ohne JavaScript-/WebGL-Fehler. Screenshot zeigt simulierte Demo-Dateien.
- Paketprüfung: Archivintegrität, alle enthaltenen Quellen, Dateimodi und Ausschluss von .env, CA, Secrets und Laufzeitdaten geprüft.

---

# Validierung v0.12 · 2026-10-20

## Aktueller Prüflauf

- `npm test`: **113/113 Tests bestanden**; `npm run check`: alle Browser-, Server- und Skriptmodule syntaktisch geprüft.
- Flugtests prüfen Position und nicht verschwindende Geschwindigkeit über automatische Dateiwechsel bei 12/18 s, mehreren Displaybreiten und Zoomstufen. Verspätete UI-Frames bleiben im bestehenden Takt; manuelle Sprünge starten an der aktuellen Position.
- Weitere Regressionen prüfen gemeinsame Flugzeit bei Dialogen/Pause, Auswahl vor dem Rendern, Beibehaltung des Zooms, Neuausrichtung einer pausierten Ansicht und kontinuierliche Phasengrenzen.
- Browser mit ausschließlich simulierten Demodaten: vollständiger automatischer Wechsel zwischen zwei Dateien über 44 Messpunkte beobachtet. Abflug geht unmittelbar in den Anflug über, danach werden die Informationen der neuen Datei eingeblendet. Die Dateisuche hält den Flugfortschritt unverändert an.
- Dateitext im Browser gemessen: 35,84 px Titel / 13,44 px Werte bei 1280 px Breite; 28/12 px im Handyformat. Responsives Layout bei 390×844, 320×740 und 844×390 geprüft; keine horizontale Seitenüberbreite. Größenwechsel bei Pause korrigiert und erneut geprüft. Kein Test auf echter iOS-Hardware.
- Nebelshader mit Präzisions-Fallback im Browser kompiliert, feine Sternhalos und niedrigere Nebelhelligkeit in der Nahansicht.
- Paket enthält alle bisherigen Funktionen. Gerätezugriff, Energie-/Sicherheitslogik und Editor-Schreibrechte wurden für dieses Darstellungsupdate nicht erweitert. Die vollständige Testsuite enthält ihre bisherigen Regressionen; keine Steueraktion an realer Hardware ausgeführt.

## Paketprüfung

Archivintegrität, vollständiger Quellvergleich, geschützte Ausschlüsse und ausführbare .command-Dateien werden vor Auslieferung geprüft. Keine .env, CA, Secrets, privaten Dateien oder Betriebsdaten im ZIP. Ein frischer entpackter Demo-Start prüft Version, Einstieg und Grafikmodule.

---

## Vorheriger Prüfstand v0.11

# Validierung v0.11 · 2026-10-20

## Automatische Prüfung

- Vollständiger Lauf mit `npm test`: **107 Tests bestanden**. Bestehende Integrations-, Sicherheits-, Energie-, Navigation-, Katalog- und Kameratests enthalten. Nach der letzten Schreibrechte-/Audit-Härtung wurden die 21 Editor-Tests erneut erfolgreich ausgeführt.
- `npm run check`: alle Browser-, Server- und Skriptmodule syntaktisch geprüft; zuletzt geänderte Module zusätzlich einzeln geprüft.
- 25 neue Tests für Editor und Ordneräste: unabhängige Freigabe, sichere relative Pfade, UTF-8/BOM/CRLF, Dateigrößen, Konflikte, konkurrierende Clients, Moduserhaltung und Schreibschutz, private begrenzte Sicherungen, No-op-Speichern, Binär-/Schlüssel-/Symlink-/Hardlink-Sperren, ausgetauschte Wurzel, getrennte App-/Editorordner, neue Dateien/Ordner, lesender Modus, Atlas-Zuordnung, Demo-Isolation, HTTP-Origin/CSRF/Schemaprüfung, Erhalt neuerer Entwürfe während einer Speicherung, Syntax-Escaping und Sicherungsexport ohne Überschreiben.
- Ordneräste behalten alle Nachfahren und echte Elternbeziehungen. Übergänge sind bei schnellen Folgewechseln kontinuierlich; reduzierte Bewegung zeigt sofort den Zielzustand. 12.000 Dateien und ihre Verbindungen im zusätzlichen Geometrietest. Bestehender 250.000-Sterne-Test weiterhin bestanden.

## Browserprüfung mit Demo- und temporären Testdateien

- Dateibaum, mehrere Tabs, Datei-Schnellsuche, neue Dateien und Ordner, Speichern über Schaltfläche und ⌘S, Suchen/Ersetzen und native Rückgängig-Funktion bedient.
- Datei außerhalb des Editors verändert: Speichern wird mit Konflikthinweis abgewiesen, der Browserentwurf bleibt vollständig erhalten. Neu laden verlangt Bestätigung zum Verwerfen.
- 320×740, 390×844, 768×1024 und 1440×900 geprüft. Keine horizontale Seitenüberbreite in den gemessenen schmalen Ansichten; Editor kann lange Codezeilen innerhalb seines Textfeldes horizontal scrollen. Mobile Seitenleiste öffnet/schließt und verschwindet nach Dateiauswahl. Diese Browser-Viewport-Prüfung ersetzt keinen Test auf echter iPad-/iPhone-Hardware oder einer iOS-Tastatur.
- Normale Atlasansicht: Documents auffächern, src als Projektast öffnen, components direkt über sein Ordnerlabel betreten; alle 31 bzw. 10 erfassten Dateisterne bleiben im gewählten Ast, Übergang „unfolding“ und anschließend „settled“. Linien führen zu Elternordnern. Kleinere Kurvensegmente sind keine zusätzlichen Dateien.
- Ordnerlink im Atlas öffnet den tatsächlich zugeordneten freigegebenen lokalen Ordner im separaten Editor-Tab. Simulierte Atlasnamen werden nicht als echte Dateien ausgegeben.
- Browserkonsole bei Editor und Ordneransicht ohne JavaScript-/WebGL-Fehler. Screenshots zeigen ausschließlich Demo-/temporäre Testdateien.

## Paketprüfung

Das ZIP wird aus einer Positivliste gebaut. 78 Dateien; keine .env, Zugangsdaten, Zertifikate, services.json, node_modules, Logs, Editorentwürfe, Sicherungen oder Energie-/Betriebsdaten. ZIP-Integrität und jeder Dateiinhalt werden mit der Quelle verglichen; .command-Startdateien haben im Archiv Ausführungsrechte.

Eine frische ZIP-Kopie separat entpackt und im entpackten Projektordner auf Port 3110 gestartet: Bootstrap v0.11.0, zwölf Frontend-Routen samt CSP, private Dateisperren, Editorinfo, vollständiger Demo-Katalog, große UTF-8-Speicherung über dem alten 8-KiB-Bodylimit, externe Versionskonflikte, Wiederherstellen des Ausgangsinhalts, neue Datei und verweigertes Überschreiben geprüft. Die öffentliche Benutzerinstanz auf Port 3100 wurde nicht verändert.

## Grenzen

Kein Zugriff auf echte Zugangsdaten, das persönliche Home-Inventar oder Server-Power-Aktionen während dieser Entwicklung. Die bereits bestehende Hardwareanbindung wurde mit den vorhandenen Tests und Simulatoren geprüft; ein Test gegen die privaten iDRAC-/Proxmox-Systeme war hier nicht Teil der Validierung. Kein Schreibtest auf echten VM-/Netzwerkfreigaben. Rechte unter macOS und eigene Ordnerfreigabe beschreibt EDITOR.md.
