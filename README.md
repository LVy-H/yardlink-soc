# YardLink SOC Simulator

Client-only operations center demo for autonomous yard tractors at **Maasvlakte II** (Rotterdam). Map-first shell with live fleet KPIs, mission dispatch, and incident handling — all simulated in the browser.

**Package name:** `yardlink-soc`

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (typically `http://localhost:5173`).

Other scripts:

```bash
npm test          # unit tests (Vitest)
npm run build     # typecheck + production bundle
npm run preview   # serve production build locally
```

## Map attribution

Basemap tiles are rendered with [MapLibre GL JS](https://maplibre.org/) using:

- **Esri World Imagery** — `Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community`
- **OpenStreetMap** overlay (optional) — `© OpenStreetMap contributors`

Attribution appears in the map corner per MapLibre/Esri/OSM requirements.

## Language (VI / EN)

Use the **VI / EN** toggle in the top bar to switch Vietnamese and English chrome instantly — no page reload. Fleet data and simulation state are unchanged; only labels and UI copy update.

## 2-minute demo pitch path

1. **Dashboard (0:00–0:20)** — Point out KPI tiles (fleet status, active missions, open incidents). Click a KPI to jump to the filtered view.
2. **Live map (0:20–0:45)** — Show Esri satellite basemap and AGVs moving along yard routes. Click a vehicle; inspector opens with live speed, battery, and actions (Hold / Release / Recall).
3. **Missions (0:45–1:15)** — Open Missions, create a container move (pickup → dropoff), assign a vehicle. Watch route polyline and FSM progress (pending → loading → in transit → delivered).
4. **Incidents (1:15–1:45)** — Open Incidents (badge pulses when open). Acknowledge and resolve with type-specific actions; map alert ring clears on resolve.
5. **Speed & dispatch (1:45–2:00)** — Bump sim speed to **4×** or **8×**; toggle auto-dispatch. Switch **VI/EN** to show bilingual ops chrome.

## Runtime notes

- **Network:** Esri and OSM tiles load from the public internet; offline or blocked tile servers show an empty map canvas while the sim still runs.
- **Client-only:** All simulation ticks run in-browser; refreshing resets world state (no persistence).
- **Desktop-first:** Layout targets SOC workstations; tablet is usable but not optimized for phones.

## Project layout

```
src/
  sim/          # engine, seed, mission FSM, spawners
  store/        # Zustand sim + UI state
  map/          # MapLibre setup, markers, routes
  components/   # shell, views, inspector, glyphs
  domain/       # types, selectors, incident actions
  data/         # yard graph coordinates
```

Spec and task plans live under `docs/superpowers/`.
