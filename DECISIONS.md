# Entscheidungen & Architektur-Dokumentation (FleetBoard)

**Tatsächlicher Zeitaufwand:** ca. 3h 15 min

---

## 1. Was ist mir im Ausgangscode aufgefallen?

### Kritisch (Stabilität, Race Conditions & Performance)

- **Client-seitiges Laden & Filtern (25.000 Datensätze):** Das Laden aller Datensätze ins Frontend blockiert die UI, frisst Bandbreite und Memory und skaliert nicht.
- **Race Conditions bei Suche & API-Latenz:** Keine Entprellung (`debounceTime`) und parallele asynchrone Calls führten dazu, dass langsamere, veraltete Responses neuere überschrieben (fehlendes `switchMap`).
- **Memory Leaks:** Fehlendes Unsubscribing / RxJS-Stream-Lifecycle-Management bei zerstörten Komponenten.
- **Fehlende Fehlerbehandlung:** Bei Serverfehlern (speziell im `FLAKY=1` Modus) blieb das UI oft im ewigen Loading-Zustand hängen oder stürzte ohne Retry-Option ab.

### Ärgerlich (UX & Wartbarkeit)

- **Kein URL-State:** Filter, Sortierung und Paginierung gingen bei Reload oder Link-Weitergabe verloren (Single Source of Truth fehlte).
- **Fehlendes A11y (Barrierefreiheit):** Status ausschließlich über Farben kodiert; keine ARIA-Labels oder Tastaturnavigation auf interaktiven Tabellenzeilen/Sortier-Headern.
- **Fehlendes Backend Error-Handling:** Ungültige Queries (Sort-Felder, negative Seiten) führten zu Crashes oder unkontrolliertem Verhalten statt strukturierter `400 Bad Request` Antworten.

### Kosmetik (Code Quality)

- Vermischung von Express-HTTP-Routing und Filterlogik erschwerte Unit-Testing ohne laufenden Server.
- Fehlende Typsicherheit (`any` im Legacy-Code) und monolithischer Komponentenaufbau.

---

## 2. Was habe ich behoben – und was bewusst nicht?

### Behoben:

1. **Pragmatisches DDD & Layering im Backend:** Trennung von HTTP-Router/Controller und isoliertem Device-Query-Service (`devices.service.ts`). Die Abfragelogik (Pagination, Search, Multiple Location-Filter, Sorting) ist pure Logik und vollständig ohne Express testbar.
2. **Serverseitige Filterung & Pagination:** Paginierte API mit Response-Metadaten (`total`, `page`, `pageSize`) und Location-Mapping (`locationName`).
3. **URL-Synchronisation & RxJS-Pipeline:** URL-Query-Parameter als Single Source of Truth via Angular Router. Vollständige Vermeidung von Race Conditions via `debounceTime(300)` und `switchMap`.
4. **Resilientes UI-State-Management:** Klar getrennte Zustände (Loading, Error mit Retry-Button, Empty, Normal) via Angular Signals & OnPush.
5. **Barrierefreiheit (A11y):** Semantische HTML-Elemente, Tastatursteuerung, ARIA-Attribute und visuelle Status-Indikatoren mit Text/Icons.

### Bewusst liegen gelassen:

- **Bulk-Update (Ticket 11 / Kür):** Priorisierung lag strikt auf Stabilität, Robustheit und A11y der Pflichtanforderungen. Ein halbfertiges Bulk-Feature hätte den 3-Stunden-Rahmen gesprengt.
- **Aufwendiges CSS/Design-System:** Pragmatisches, sauberes Standard-Styling statt stundenlangem Pixel-Pushing oder Einführung schwerer Komponentenbibliotheken.
- **Globales State-Management (NgRx Store):** Für den Scope einer einzelnen, URL-getriebenen Tabelle wäre ein globaler State Store (Store/Effects) massives Over-Engineering. Lokale Signals/SignalStore reichen vollkommen.

---

## 3. Architektur und Trade-offs

### Architektur-Entscheidungen & Trade-offs:

- **URL als Single Source of Truth vs. In-Memory Store:** Wir binden den Zustand an die URL. Das garantiert nahtlose History-Navigation (Back/Forward) und Shareability ohne Redundanz.
- **In-Memory-Suche vs. Datenbank:** Für 25.000 Geräte ist ein Node.js In-Memory-Array im Heap völlig ausreichend und extrem schnell (< 10 ms CPU-Zeit nach IO). Der Trade-off: Speicherbedarf im Node-Prozess.

### Was passiert bei 2 Millionen Geräten? (Skalierung)

- **Was fällt zuerst um:** Die JSON-In-Memory-Verarbeitung im Node-Heap (`devices.json`) stößt an die Node V8-Speichergrenzen und blockiert bei Volltext-Scans die Event-Loop.
- **Lösung:**
  1. Migration auf eine relationale Datenbank (z. B. PostgreSQL) oder eine Suchmaschine (Elasticsearch / Meilisearch) mit B-Tree-Indizes auf `status`, `locationId` und GIN-Indizes für die Volltextsuche (`q`).
  2. Cursor-basierte Paginierung (Keyset Pagination) statt `OFFSET/LIMIT`, da `OFFSET` bei 2 Mio. Zeilen auf den hinteren Seiten Performance-Einbrüche erzeugt.
  3. Caching-Layer (Redis) für häufig abgefragte Filter/Locations.

### Was passiert, wenn 3 weitere Teams die Komponente mitbenutzen?

- **Was fällt zuerst um:** Monolithische Kopplung von Domain-Logik, Datenabruf und UI.
- **Lösung:**
  - Auslagern in eine wiederverwendbare Smart/Dumb-Struktur oder ein eigenes Microfrontend/Shared-Library (z. B. `@fleet/ui-device-table`).
  - Klare Domain-Interfaces & OpenAPI-Spec (Contract-First), damit Backend- und Frontend-Teams entkoppelt arbeiten können.

---

## 4. Tests

### Warum genau diese Stellen?

1. **Backend (Device Query Service):** Test der isolierten Filter-/Sortier- und Paginierungslogik gegen Grenzfälle (z. B. ungültige Sortierfelder, negative Pages, Filter ohne Treffer). Da dies das Core-Domain-Verhalten definiert, muss es 100% regressionsfrei sein.
2. **Frontend (Device Service / Stream Pipeline):** Test des Fehlerhandlings und der Entprellung/Race-Condition-Vermeidung. Die Zuverlässigkeit bei instabilen Netzen (`FLAKY=1`) ist der größte Hebel für die User Experience.

### Was hätte ich als Nächstes abgesichert?

- **E2E-Tests (Playwright/Cypress):** Testen des kompletten Flows inkl. URL-Sync (Filter setzen -> Reload -> URL prüfen -> Back-Button).
- **A11y Automated Audit:** Integration von `axe-core` im Unit-/E2E-Testlauf zur Erkennung von Kontrast- oder ARIA-Problemen.

---

## 5. Womit bin ich nicht zufrieden?

- **Standort-Auflösung im Backend:** Aktuell wird die `locations.json` bei jedem Abruf gemappt bzw. im Speicher gehalten. Bei relationalen Datenstrukturen gehört dies über einen `JOIN` gelöst.
- **Keine virtualisierte Tabelle (Virtual Scrolling):** Bei `pageSize=100` rendert das DOM 100 Zeilen. Für noch flüssigere UX bei größeren Tabellenansichten wäre `CDK Virtual Scroll` die nächste Optimierung.
- **Test-Tiefe im Frontend:** Aus Zeitgründen wurden primär die Service- und Logikschichten sowie Basiskomponenten getestet; die visuelle Komponenten-Interaktion unter `FakeAsyncZone` könnte noch tiefer abgedeckt werden.
