# YardLink SOC Simulator — Design Spec

**Date:** 2026-08-11  
**Status:** Draft for user review  
**Product working name:** YardLink

## 1. Purpose

A **demo / pitch** simulator of a Security / Operations Center (SOC) for **autonomous container terminal tractors (AGVs)** at a real port site. The operator supervises a self-driving yard fleet the way a warehouse SOC watches AMRs: vehicles execute missions autonomously; the human dispatches work and intervenes on exceptions.

**Success criteria for the demo:**

- Feels like a real control room, not a generic SaaS dashboard.
- Live Map uses a **realistic map** (MapLibre + real satellite/street tiles), not a schematic wireframe.
- All five product areas from the brief are usable in one session without a backend.
- VI/EN language switch works across the UI.
- Operator can both watch auto-generated workload and actively dispatch / intervene.

## 2. Decisions (locked)

| Topic | Choice |
|-------|--------|
| Purpose | Demo / pitch |
| Site | Maasvlakte II (Rotterdam) — real OSM/satellite geography |
| Basemap | **MapLibre GL** + real tiles (Esri World Imagery and/or MapTiler/OSM streets). No Google Maps API key |
| Shell | **Map-first command**: left icon rail, center map always mounted, right inspector |
| Stack | **React 19** + Vite + TypeScript, Zustand, CSS design tokens, i18next |
| Architecture | **Client-only** simulation (no server) |
| Interaction | Auto workload **and** operator dispatch / intervene |
| Persistence | None (optional deterministic seed for stable demos) |

## 3. Architecture

```
┌─────────────────────────────────────────────────────────┐
│  React UI (map-first shell + i18n)                      │
│  MapLibre map (always mounted) + overlays / panels      │
└───────────────────────────┬─────────────────────────────┘
                            │ subscribe / actions
┌───────────────────────────▼─────────────────────────────┐
│  Zustand stores                                         │
│  ui · sim · fleet · missions · incidents · yard         │
└───────────────────────────┬─────────────────────────────┘
                            │ tick (10 Hz, scaled by sim speed)
┌───────────────────────────▼─────────────────────────────┐
│  Sim engine                                             │
│  clock · mission FSM · movement along routes            │
│  battery · autopilot spawn · incident spawn · assign    │
└─────────────────────────────────────────────────────────┘
```

- **Tick:** fixed timestep ~10 Hz via `requestAnimationFrame` with accumulator; positions interpolate for smooth rendering.
- **Sim speed:** 1× / 4× / 8× multiplies dt.
- **Seed:** scenario factory builds vehicles, containers, yard graph, initial missions/incidents from a constant seed so pitches are reproducible when desired.

### 3.1 Tech choices

- `maplibre-gl` for map; custom HTML/SVG markers for vehicles (not emoji pins).
- Satellite-first style with optional streets overlay toggle for readability during talk track.
- No React Query / router complexity beyond light view state in `uiStore` (`activeView`).
- Design tokens in CSS variables; no purple-on-white / cream-serif AI defaults.

## 4. Domain model

### Vehicle

- `id`, `callsign`
- `status`: `available` | `running` | `loading` | `charging` | `error` | `held`
- `batteryPct`, `speedKph`, `gpsOk`, `linkOk`
- `position: { lng, lat }`, `headingDeg`
- `containerId?`, `missionId?`, `alerts[]`
- `routeProgress` (0–1 along current edge)

### Container

- `id` (e.g. `MSCU1234567`-style)
- `isoSize`: `20` | `40`
- `paint` (shipping-line-inspired solid color — rendered as ISO box silhouette, never a labeled square stub)
- `state`: `stacked` | `on_vehicle` | `at_quay` | `at_gate`

### Mission

- `code` (e.g. `MSN-1042`)
- `containerId`, `pickupNodeId`, `dropoffNodeId`, `vehicleId?`
- `status`: `pending` → `assigned` → `loading` → `in_transit` → `unloading` → `delivered` | `cancelled`
- UI groups `assigned` with pre-load; progress bar maps FSM + route distance.
- `progress` 0–100, `etaSimSec`, `createdAt`, `updatedAt`

### Incident

- `id`, `type`: `obstacle` | `gps_lost` | `link_lost` | `low_battery` | `sensor` | `wrong_route` | `emergency`
- `severity`: `low` | `medium` | `high` | `critical`
- `vehicleId?`, `zoneId?`, `message`
- `status`: `open` → `acknowledged` → `resolved`
- `resolutionAction?`

### Yard graph

Named nodes (quay berths, stack blocks, gate, chargers, repair) with geodetic coordinates inside the Maasvlakte II viewport, plus directed edges (polylines) used for movement. Pickup/dropoff = nodes, not free clicks.

## 5. UI specification

### 5.1 Shell

- **Top bar:** brand YardLink, site label, live clock (sim time), speed control, auto-dispatch toggle, language VI | EN.
- **Left rail:** Dashboard, Live Map, Vehicles, Missions, Incidents (icons + tooltip; badge on Incidents for open count).
- **Center:** MapLibre map always mounted; dimmed chrome when a list-heavy view is active but map remains visible underneath or as primary canvas per view rules below.
- **Right inspector:** context for selected vehicle / mission / incident; empty state = site summary.

### 5.2 Dashboard

- Compact KPI HUD over map: total vehicles, running, available (idle), charging, error, active missions, open incidents.
- KPI click applies map filter + focuses related list in inspector.
- No heavy chart page.

### 5.3 Live Map

- Centered on Maasvlakte II with sensible default zoom for yard ops.
- Layers: basemap tiles, yard route polylines (subtle), node markers (pickup/dropoff/charger), vehicles.
- Vehicle glyph: top-down / isometric-leaning SVG tractor; if carrying, attach ISO container block at correct aspect ratio; status color ring (green running, amber loading/charging, red error, blue available).
- Click vehicle → select + inspector quick facts (status, battery, mission, container).
- Selected mission highlights its path and endpoints.

### 5.4 Vehicle Status

- Filterable list by status; search by callsign.
- Detail: battery, speed, GPS, connection, container, current mission, alerts.
- Actions: Hold, Release, Recall to charge (if available / held / recoverable error).

### 5.5 Mission / Job

- Table + status pipeline visualization: Pending → Loading → In Transit → Delivered (internal assigned/unloading folded into adjacent UI steps).
- Create mission form: container (existing free), pickup, dropoff, optional vehicle assign.
- Actions: Assign / Reassign / Cancel.
- Live progress + ETA from sim.

### 5.6 Incident Center

- Queue sorted by severity then age.
- Ack → Resolve with action (e.g. clear obstacle, reset link, send to charge, reassign mission, emergency stop clear).
- Map pulses / rings on involved vehicles or zones.

### 5.7 Visual language

- Industrial control room: deep steel blues/chars, amber warnings, teal OK, crimson critical.
- Typography: IBM Plex Sans + IBM Plex Mono.
- Motion: vehicle easing along path; incident pulse; inspector cross-fade; KPI count-up on seed — intentional, not decorative noise.
- Anti-slop: no purple gradient theme, no cream/serif brochure look, no glassmorphic stat islands, no emoji as assets, no “CONTAINER” text rectangles.

### 5.8 i18n

All chrome labels, status enums, incident messages, and empty states via i18next (`vi`, `en`). Seeded IDs (mission codes, callsigns, container numbers) stay language-invariant.

## 6. Simulation rules

### Fleet seed

- ~16 AGVs.
- Mix: ~30% on missions, some at chargers, some available, 1–2 in error/open incident for immediate demo color.

### Movement

- Vehicles follow yard graph edges at capped speed (~15–25 km/h scaled).
- Simple yield: if two vehicles approach same node, one waits briefly (no full traffic AI).

### Mission FSM

1. Pending (unassigned)  
2. Assigned (vehicle en route to pickup empty or waiting)  
3. Loading (dwell at pickup)  
4. In transit (to dropoff with container)  
5. Unloading (dwell at dropoff)  
6. Delivered  

Auto-assign: nearest available vehicle by graph distance when auto-dispatch is on.

### Battery

- Drain while `running` / `loading` / `unloading`; charge while `charging`.
- Below 20%: raise `low_battery` incident; prefer recall-to-charge over new assigns.

### Autopilot spawn

- New missions every 8–20s sim-scaled while under a mission cap.
- Incidents spawn infrequently with weighted types; emergency rare.

### Operator overrides

May always: create/assign/reassign/cancel mission; ack/resolve incident; hold/release/recall vehicle; toggle auto-dispatch and sim speed.

## 7. Out of scope (YAGNI)

- Backend, auth, multiplayer
- Real TOS/ECS integration
- Perfect collision avoidance / traffic lights
- Weather, crane simulation, vessel schedules
- Persistence / multi-scenario editor
- Mobile-first layout (desktop demo primary; usable tablet OK)

## 8. Verification (demo checklist)

- [ ] `npm run dev` shows Maasvlakte basemap with moving AGVs
- [ ] Dashboard KPIs match fleet/mission/incident counts
- [ ] Click vehicle on map opens inspector with live telemetry
- [ ] Create + assign mission moves a real vehicle along a visible route
- [ ] Incident appears, can Ack and Resolve with map cue clearing
- [ ] VI/EN switch updates chrome without reload
- [ ] Sim speed 4×/8× visibly accelerates motion and spawns
- [ ] No labeled placeholder squares used as containers

## 9. Project layout (planned)

```
/
  package.json
  index.html
  src/
    main.tsx
    App.tsx
    styles/tokens.css
    i18n/
    sim/          # engine, seed, fsm, spawner
    store/        # zustand
    map/          # MapLibre setup, markers, layers
    components/   # shell, views, inspector, glyphs
    data/         # yard graph coordinates
  docs/superpowers/specs/...
```
