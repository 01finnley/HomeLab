# Validierung · Version 0.3 · Liquid Glass

Geprüft am 15. Oktober 2026 auf macOS mit Node.js v25.2.1. Ziel bleibt Node.js 22+ auf Mac mini M1. Keine neue npm-Abhängigkeit und kein Build.

## Automatisiert

Alle 16 bestehenden Tests bestanden. Sie prüfen CIDR-/Host-/Origin-/CSRF-Schutz, geschützte Secrets, Sensorparser, Aktions-Allowlist, einmalige zielgebundene Bestätigung, Audit/Cooldown, Status-Coalescing, IPMI-Adapter ohne Shell, Proxmox-Token/TLS, bereinigte Gastkonfiguration, Service-URL-Regeln, Gast-Cache, unabhängige Zusatzabfragen, Diagnose-Export und Manifest/Icons.

JavaScript-Syntaxprüfung mit npm run check bestanden. Geräteadapter, Konfigurations-/Netzwerkmodule und .env.example mit Version 0.2 verglichen: unverändert. Backend-API-Implementierung abgesehen von Versionsangaben ebenfalls identisch.

## Browserprüfung mit Demo-Daten

- Desktop-Glasnavigation und dunkle Datenkarten visuell geprüft; zusätzlich bei 1280 × 900 ohne horizontalen Überlauf.
- Smartphone 390 × 844: Glas-Detailfenster vollständig innerhalb der Breite, Dialoginhalt und Dialogbreite identisch. 320 × 740: Dokumentbreite 320 px; Navigation zwischen x=8 und x=312 innerhalb des Viewports.
- iPad 768 × 1024: Dokumentbreite 768 px; Glas-Detailfenster und Inhalt beide 726 px, kein horizontaler Überlauf.
- VM-Detailfenster, Bestätigungsdialog und Abbrechen/Rückkehr geprüft. Keine echte Geräteaktion ausgeführt.
- Suche filtert Home Assistant korrekt.
- Bestehender Favorit aus 0.2 bleibt sichtbar.
- Unter Verbindungen Darstellung auf Weniger Transparenz gestellt: tatsächlich wirksamer Hintergrundfilter none. Nach Neuladen weiterhin ausgewählt.
- Rückkehr zu Liquid Glass: tatsächlicher Filter blur(28px) saturate(1.35). Glasscheiben und Lichtkanten sichtbar, Messwerte lesbar.
- Keine Browserfehler oder Warnungen in der geprüften Sitzung.

## Grenzen

Glasdarstellung ist eine CSS-Umsetzung im Browser, keine native Apple-Liquid-Glass-Engine. Keine physische iPhone-/iPad-Safari-Sitzung, keine Geräte-Leistungsmessung und kein unabhängiger Security-Audit. Präferenzen für reduzierte Transparenz/Bewegung und Kontrast sind als CSS-Regeln vorhanden und greifen, soweit der Browser diese Systemvorgaben bereitstellt. Die manuelle Einstellung Weniger Transparenz wurde tatsächlich geprüft; ein Browser ohne backdrop-filter wurde nicht separat ausgeführt.

Keine Zugangsdaten vorhanden. Reale iDRAC-/Proxmox-Verbindung, Guest Agent, Token-ACLs, Browser-Konsolenlogin, TLS-Zertifikat und Shutdown-Verhalten wurden nicht auf der Benutzer-Hardware erneut geprüft. Der Demo-Modus verwendet ausschließlich simulierte Geräte und liest keine .env/Secret-Dateien.

Die Lieferung enthält keine .env, CA-/Secret-Dateien, services.json oder Audit-/Testlogs. Diese müssen lokal aus der bisherigen Einrichtung übernommen werden. Details siehe UPGRADE.md.
