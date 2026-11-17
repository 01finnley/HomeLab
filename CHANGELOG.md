# 0.2.0 · 13. Oktober 2026

Schwarze Web-App mit erweiterter Dienstverwaltung. Neue Gast-Details, Netzwerk, Stundenverlauf, Snapshots, Web-Konsole, Suche, Sortierung, Favoriten, optionale Service-Links und Diagnose-Export. Web-App-Manifest/Icons und mobile Navigation.

Alle 0.1-Steuerfunktionen und Schutzmechanismen bleiben bestehen. `.env` kompatibel. Zusätzliche Konfigurationswerte optional. CPU-Historie und Gast-Details werden im Backend gecacht; erfolgreiche Aktionen verwerfen die betroffenen Caches. Browser-Timeout berücksichtigt das konfigurierte IPMI-Zeitlimit. Node-Namen schließen reine Pfadsegmente wie `..` aus.

Die Konsole wird mit dem ausgewählten Gast in Proxmox geöffnet und verwendet dessen eigenen Login. Kein Token-basiertes Konsolen-Proxying. Lesende Konfiguration wird nach einer festen Feldliste bereinigt.
