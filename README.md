# FleetBoard – Geräteübersicht

Dieses Repository enthält die Lösung für die FleetBoard Coding-Challenge. Das Projekt demonstriert eine pragmatische Trennung von Zuständigkeiten (Domain-Driven Design) sowohl im Backend als auch im Frontend.

## 1. Projektstruktur

Das Repository ist in zwei Hauptbereiche unterteilt:

- `/backend`: Node.js/Express API. Enthält die serverseitige Abfragelogik (Paginierung, Filterung, Suche, Sortierung) entkoppelt von der HTTP-Schicht.
- `/frontend`: Angular-Applikation. Implementiert eine strikte Smart/Dumb-Komponentenarchitektur zur Darstellung der Gerätedaten, synchronisiert mit URL-Parametern (Single Source of Truth).
- `DECISIONS.md`: Dokumentation der getroffenen Architektur-Entscheidungen, Trade-offs und gelösten Schwachstellen.

---

## 2. Startbefehle

> **Hinweis zu Testdaten:** Die Testdaten (25.000 Geräte und 40 Standorte) liegen bereits generiert im Repository unter `backend/data/`. Ein erneutes Ausführen des Seed-Skripts ist nicht zwingend erforderlich (kann bei Bedarf aber via `node tools/seed.js` ausgeführt werden).

### Backend (Node.js / Express)

Wechsle in den Backend-Ordner, installiere die Abhängigkeiten und starte den Server:

```bash
cd backend
npm install
node server.js
```

Flaky-Modus (Simulation von instabilem Netz & 500er-Fehlern):

```bash
FLAKY=1 node server.js
```

### Frontend (Angular / vite)

Wechsle in den Frontend-Ordner, installiere die Abhängigkeiten und starte den Server:

```bash
cd frontend
npm install
npm start
```

Das Frontend ist anschließend unter http://localhost:4200 erreichbar.
Die API-Requests (/api/\*) werden automatisch über die proxy.conf.json an http://localhost:3000 weitergeleitet.

### Tests ausführen

- **Backend-Tests:**
  ```bash
    cd backend
    npm test
  ```
- **Frontend-Tests:**
  ```bash
    cd frontend
    npm test
  ```
