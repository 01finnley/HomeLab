**Neu in v0.18:** Kamera-Livebilder und 30-Sekunden-Rückblick unter Devices, optional schwebend im Zimmer. Bilder bleiben im RAM; keine Aufnahmen auf Datenträger. Anleitung: [CAMERA_VIEW.md](CAMERA_VIEW.md).

# Dein Zimmer · v0.17

Das Modell verwendet jetzt deinen gemessenen Grundriss: **3,60 m Länge × 3,20 m Breite**, Bett ungefähr **2 × 1 m**, niedrige Wand unter der Schräge **1,10 m**. Eine Modelleinheit entspricht einem Zentimeter. Die Gesamthöhe ist vorläufig auf 2,50 m gesetzt; Positionen und die noch unbekannten Möbelmaße bleiben aus den Fotos geschätzt. Keine Behauptung eines millimetergenauen 3D-Scans.

Die sieben neuen Fotos bestimmen die Ausstattung: quer liegendes weißes Tagesbett mit langem Rückenteil, zwei Endteilen und drei Schubladen; Fenster mit Rollladenkasten, hohem Rippenheizkörper und kleinem Nachttisch; kompakter Schreibtisch mit zwei Monitoren, Unterschrank, Stuhl und dunkler Wandablage; Spiegel knapp darüber. Der breite dreispaltige Schrank besitzt offene mittlere Fächer und das Tablet auf der Oberseite. Dazu kommen weiße Tür, Leinwand mit Kasten, niedriges Medienmöbel mit offenen Elektronikfächern, Soundbar, Lautsprecher, Teppich, Projektorablage, zentrale Pendellampe und Wolkendecke.

Die Fußleistenbeleuchtung, Lichtreflexionen, Gerätepositionen und geschätzten Personenbereiche verwenden den kleineren Grundriss. Die durchgehende Kamerafahrt unter `/room` wurde neu auf Bett, Arbeitsplatz und Decke ausgerichtet. Kein Zwischenhalt oder Szenen-Neuladen nötig.

Unter **Kosmos → Devices → Zimmer** bleiben Ziehen, Zoom, Perspektive, Draufsicht, ausblendbare Decke, Raumfokus, Lichtbedienung und Wechsel zum bisherigen Kosmos erhalten. Gerätefarben folgen ausschließlich bestätigten Zuständen. Hue ohne Bridge bleibt unbekannt. Die Kamera der Dateigalaxie wird beim Zurückwechseln wiederhergestellt.

Die Originalfotos sind weder Web-Assets noch Bestandteil der ZIP. Geometrie: `public/room-model.mjs`; Kamerafahrt: `public/room-tour.mjs`; Licht: `public/room-renderer.mjs`. Keine zusätzlichen WebGL-Bibliotheken oder Internetdienste erforderlich.
