# FleetBoard – Geräteübersicht

Dieses Repository enthält die Lösung für die FleetBoard Coding-Challenge. Das Projekt demonstriert eine pragmatische Trennung von Zuständigkeiten (Domain-Driven Design) sowohl im Backend als auch im Frontend.

## 1. Projektstruktur

Das Repository ist in zwei Hauptbereiche unterteilt:

- `/backend`: Node.js/Express API. Enthält die serverseitige Abfragelogik (Paginierung, Filterung, Suche, Sortierung) entkoppelt von der HTTP-Schicht.
- `/frontend`: Angular-Applikation. Implementiert eine strikte Smart/Dumb-Komponentenarchitektur zur Darstellung der Gerätedaten, synchronisiert mit URL-Parametern (Single Source of Truth).
- `DECISIONS.md`: Dokumentation der getroffenen Architektur-Entscheidungen, Trade-offs und gelösten Schwachstellen.

---

## 2. Startbefehle

### Backend

Wechsle in den Backend-Ordner und installiere die Abhängigkeiten. Beim ersten Start müssen zudem die Testdaten (25.000 Geräte) generiert werden:

```bash
cd backend
npm install
node tools/seed.js
```
