# YardLink SOC Simulator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-only bilingual (VI/EN) SOC simulator where autonomous yard tractors run container missions on a real MapLibre basemap of Maasvlakte II, with dashboard KPIs, vehicle/mission/incident ops, and operator dispatch controls.

**Architecture:** React 19 + Vite SPA. A fixed-timestep sim engine mutates Zustand stores (~10 Hz, speed-scaled). MapLibre stays mounted in a map-first shell; views are rail-selected overlays/panels. No backend.

**Tech Stack:** React 19, Vite, TypeScript, Zustand, MapLibre GL, i18next, Vitest, CSS variables (IBM Plex Sans/Mono via `@fontsource`).

**Spec:** `docs/superpowers/specs/2026-08-11-yardlink-soc-simulator-design.md`

## Global Constraints

- React **19** (latest 19.2.x), Vite, TypeScript strict.
- Basemap: **MapLibre GL** + real tiles (default Esri World Imagery; optional OSM streets overlay). No Google API.
- Site: **Maasvlakte II**, ≈ center `[4.055, 51.955]`.
- Shell: **map-first** — left rail, center map always mounted, right inspector.
- Locale: **VI/EN** via i18next for all chrome/status copy; IDs stay invariant.
- Visual: industrial steel/amber/teal; IBM Plex; **no** purple SaaS theme, cream-serif look, emoji assets, or labeled “CONTAINER” rectangles — ISO box SVG only.
- Client-only sim; no auth/persistence.
- Fleet seed ≈ **16** AGVs; mission FSM + incident types exactly as spec.
- Commits: small, conventional (`feat:`, `test:`, `style:`, `chore:`).

---

## File structure

```
package.json
vite.config.ts
tsconfig.json
tsconfig.app.json
tsconfig.node.json
index.html
vitest.config.ts
src/
  main.tsx
  App.tsx
  styles/tokens.css
  styles/global.css
  i18n/index.ts
  i18n/locales/en.json
  i18n/locales/vi.json
  domain/types.ts
  domain/ids.ts
  data/yardGraph.ts
  sim/rng.ts
  sim/pathing.ts
  sim/missionFsm.ts
  sim/engine.ts
  sim/seed.ts
  sim/spawners.ts
  store/uiStore.ts
  store/simStore.ts
  store/fleetStore.ts
  store/missionStore.ts
  store/incidentStore.ts
  store/index.ts
  map/basemapStyle.ts
  map/MapStage.tsx
  map/VehicleMarker.tsx
  map/RouteLayer.tsx
  components/shell/AppShell.tsx
  components/shell/TopBar.tsx
  components/shell/LeftRail.tsx
  components/shell/Inspector.tsx
  components/glyphs/TractorGlyph.tsx
  components/glyphs/IsoContainer.tsx
  components/views/DashboardHud.tsx
  components/views/VehicleView.tsx
  components/views/MissionView.tsx
  components/views/IncidentView.tsx
  components/forms/CreateMissionForm.tsx
  hooks/useSimLoop.ts
src/sim/__tests__/missionFsm.test.ts
src/sim/__tests__/pathing.test.ts
src/sim/__tests__/engine.test.ts
src/sim/__tests__/seed.test.ts
```

---

### Task 1: Scaffold app + design tokens + i18n

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `vitest.config.ts`, `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/styles/global.css`, `src/i18n/index.ts`, `src/i18n/locales/en.json`, `src/i18n/locales/vi.json`
- Test: manual `npm run dev` + `npm test` smoke

**Interfaces:**
- Produces: runnable Vite app; `i18n` default `en` with `vi` resources; CSS vars `--bg`, `--panel`, `--ok`, `--warn`, `--danger`, `--accent`, `--text`, `--muted`, `--rail-w`, `--inspector-w`

- [ ] **Step 1: Scaffold**

```bash
cd /tmp/tmp.MEPy4FfluM
npm create vite@latest . -- --template react-ts
# If non-empty dir blocks create: manually write package.json equivalent to Vite react-ts template
npm install
npm install zustand maplibre-gl i18next react-i18next @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom
```

Ensure `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 2: Tokens + fonts + i18n stub**

`src/styles/tokens.css` — set industrial palette (charcoal `#0b1218`, panel `#121c27`, ok `#3ecf8e`, warn `#f0b429`, danger `#e45757`, accent `#5b9fd4`, text `#e8eef5`, muted `#8aa0b5`). Import IBM Plex in `main.tsx`.

Minimal locales:

```json
{
  "app": { "name": "YardLink", "site": "Maasvlakte II" },
  "nav": {
    "dashboard": "Dashboard",
    "map": "Live Map",
    "vehicles": "Vehicles",
    "missions": "Missions",
    "incidents": "Incidents"
  },
  "status": {
    "available": "Available",
    "running": "Running",
    "loading": "Loading",
    "charging": "Charging",
    "error": "Error",
    "held": "Held"
  }
}
```

Vietnamese file mirrors keys with proper VI copy.

- [ ] **Step 3: Smoke App**

`App.tsx` renders `<h1>{t('app.name')}</h1>` and a language toggle button switching `i18n.changeLanguage`.

- [ ] **Step 4: Verify**

Run: `npm run dev` — page loads, toggle switches label language.  
Run: `npm test` — exits 0 (0 tests OK) or add empty pass later.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "$(cat <<'EOF'
chore: scaffold YardLink Vite React 19 app with tokens and i18n

EOF
)"
```

---

### Task 2: Domain types + yard graph + RNG seed helpers

**Files:**
- Create: `src/domain/types.ts`, `src/domain/ids.ts`, `src/data/yardGraph.ts`, `src/sim/rng.ts`
- Test: `src/sim/__tests__/pathing.test.ts` (after pathing in Task 3 — for this task only graph integrity test)
- Create: `src/data/__tests__/yardGraph.test.ts`

**Interfaces:**
- Produces:
  - Types: `Vehicle`, `Container`, `Mission`, `Incident`, `YardNode`, `YardEdge`, `VehicleStatus`, `MissionStatus`, `IncidentType`, `LngLat`
  - `yardGraph: { nodes: Record<string, YardNode>, edges: YardEdge[], neighbors(id): string[] }`
  - `mulberry32(seed: number): () => number`
  - ID helpers: `makeCallsign(i)`, `makeMissionCode(n)`, `makeContainerId(rng)`

- [ ] **Step 1: Write failing graph test**

```ts
import { describe, it, expect } from 'vitest'
import { yardGraph } from '../yardGraph'

describe('yardGraph', () => {
  it('has chargers, quay, stack, gate and connected edges', () => {
    const types = new Set(Object.values(yardGraph.nodes).map((n) => n.kind))
    expect(types.has('charger')).toBe(true)
    expect(types.has('quay')).toBe(true)
    expect(types.has('stack')).toBe(true)
    expect(types.has('gate')).toBe(true)
    expect(yardGraph.edges.length).toBeGreaterThan(8)
    for (const e of yardGraph.edges) {
      expect(yardGraph.nodes[e.from]).toBeTruthy()
      expect(yardGraph.nodes[e.to]).toBeTruthy()
      expect(e.coordinates.length).toBeGreaterThanOrEqual(2)
    }
  })
})
```

- [ ] **Step 2: Run test — expect FAIL**

Run: `npm test -- src/data/__tests__/yardGraph.test.ts`  
Expected: FAIL module not found

- [ ] **Step 3: Implement types + graph**

Place ≥12 nodes within bbox roughly `lng 4.03–4.08`, `lat 51.94–51.97`. Edge `coordinates` are `[lng,lat][]` polylines (can be 2-point for v1). Kinds: `quay | stack | gate | charger | repair | junction`.

- [ ] **Step 4: Run test — PASS**

- [ ] **Step 5: Commit**

```bash
git add src/domain src/data src/sim/rng.ts
git commit -m "feat: add domain types and Maasvlakte yard graph"
```

---

### Task 3: Pathing + mission FSM (pure)

**Files:**
- Create: `src/sim/pathing.ts`, `src/sim/missionFsm.ts`
- Test: `src/sim/__tests__/pathing.test.ts`, `src/sim/__tests__/missionFsm.test.ts`

**Interfaces:**
- Produces:
  - `shortestPath(fromId: string, toId: string): string[]` — node id path inclusive
  - `pathCoordinates(nodeIds: string[]): [number, number][]`
  - `interpolateAlong(coords: [number, number][], t: number): { lng: number; lat: number; headingDeg: number }`
  - `advanceMission(status: MissionStatus, event: MissionEvent): MissionStatus`
  - `MissionEvent = 'assign' | 'arrive_pickup' | 'finish_load' | 'arrive_dropoff' | 'finish_unload' | 'cancel'`

- [ ] **Step 1: Failing tests**

```ts
// pathing.test.ts
it('finds a route from quay to gate', () => {
  const path = shortestPath('quay_a', 'gate_main')
  expect(path[0]).toBe('quay_a')
  expect(path.at(-1)).toBe('gate_main')
  expect(path.length).toBeGreaterThan(1)
})

it('interpolates endpoints', () => {
  const p0 = interpolateAlong([[0,0],[1,0]], 0)
  const p1 = interpolateAlong([[0,0],[1,0]], 1)
  expect(p0.lng).toBeCloseTo(0)
  expect(p1.lng).toBeCloseTo(1)
})

// missionFsm.test.ts
it('walks happy path', () => {
  let s: MissionStatus = 'pending'
  s = advanceMission(s, 'assign') // assigned
  s = advanceMission(s, 'arrive_pickup') // loading
  s = advanceMission(s, 'finish_load') // in_transit
  s = advanceMission(s, 'arrive_dropoff') // unloading
  s = advanceMission(s, 'finish_unload') // delivered
  expect(s).toBe('delivered')
})
```

Use real node ids from `yardGraph` (adjust test ids to match implemented names).

- [ ] **Step 2: Run — FAIL**

- [ ] **Step 3: Implement BFS pathing + FSM switch**

Illegal transitions leave status unchanged (or throw in tests prefer unchanged + return).

- [ ] **Step 4: Run — PASS**

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: add yard pathing and mission state machine"
```

---

### Task 4: Seed world + sim engine tick

**Files:**
- Create: `src/sim/seed.ts`, `src/sim/engine.ts`, `src/sim/spawners.ts`
- Test: `src/sim/__tests__/seed.test.ts`, `src/sim/__tests__/engine.test.ts`

**Interfaces:**
- Produces:
  - `createWorld(seed?: number): WorldState` where `WorldState = { vehicles, containers, missions, incidents, simTimeSec, autoDispatch, nextMissionSeq }`
  - `tick(world: WorldState, dtSec: number): WorldState` — pure immutable update preferred (or structured clone mutate-return for speed; pick **immutable shallow copy** for testability)
  - Movement: vehicles with `missionId` advance along cached route; on node arrival emit mission events; battery drain/charge
  - `maybeSpawnMission(world, rng)`, `maybeSpawnIncident(world, rng)` called from tick on intervals

- [ ] **Step 1: Seed test**

```ts
it('seeds ~16 vehicles with mixed statuses', () => {
  const w = createWorld(42)
  expect(w.vehicles.length).toBe(16)
  expect(w.vehicles.some((v) => v.status === 'charging')).toBe(true)
  expect(w.missions.length).toBeGreaterThan(0)
})
```

- [ ] **Step 2: Engine test**

```ts
it('moves a running vehicle over time', () => {
  const w0 = createWorld(7)
  const runner = w0.vehicles.find((v) => v.status === 'running')!
  let w = w0
  for (let i = 0; i < 120; i++) w = tick(w, 0.5)
  const v = w.vehicles.find((x) => x.id === runner.id)!
  const moved =
    Math.hypot(v.position.lng - runner.position.lng, v.position.lat - runner.position.lat) > 1e-6
  expect(moved || v.status !== 'running').toBe(true) // progressed or completed segment
})
```

- [ ] **Step 3: Implement seed + tick + spawners**

Rules from spec: dwell 15–40s load/unload; battery &lt;20% → `low_battery` incident; autopilot mission every 8–20s under cap (e.g. max 10 active); speed cap ~20 km/h converted to deg/sec along polyline length heuristically (`meters * 1e-5`≈deg for short edges OK for demo).

- [ ] **Step 4: Tests PASS**

- [ ] **Step 5: Commit**

```bash
git commit -am "feat: add world seed and simulation tick engine"
```

---

### Task 5: Zustand stores + sim loop hook

**Files:**
- Create: `src/store/*.ts`, `src/hooks/useSimLoop.ts`
- Modify: `src/App.tsx`
- Test: light store action test `src/store/__tests__/actions.test.ts`

**Interfaces:**
- Produces:
  - `useSimStore`: `{ world, speed: 1|4|8, setSpeed, replaceWorld, patchWorld }`
  - Or split stores that all read/write slices of world — **prefer single `useSimStore` holding `WorldState`** plus `useUiStore` for view/selection/lang to avoid sync bugs
  - Actions: `selectEntity`, `createMission`, `assignMission`, `cancelMission`, `ackIncident`, `resolveIncident`, `holdVehicle`, `releaseVehicle`, `recallToCharge`, `setAutoDispatch`, `setView`
  - `useSimLoop()` starts rAF, calls `tick` with `dt * speed`, writes store

- [ ] **Step 1: Action test**

```ts
it('assignMission attaches vehicle', () => {
  useSimStore.getState().reset(42)
  const { missions, vehicles } = useSimStore.getState().world
  const m = missions.find((x) => x.status === 'pending')!
  const v = vehicles.find((x) => x.status === 'available')!
  useSimStore.getState().assignMission(m.id, v.id)
  const m2 = useSimStore.getState().world.missions.find((x) => x.id === m.id)!
  expect(m2.vehicleId).toBe(v.id)
  expect(m2.status).toBe('assigned')
})
```

- [ ] **Step 2: Implement stores + actions wiring into pure helpers**

- [ ] **Step 3: Tests PASS; App mounts `useSimLoop` and shows vehicle count from store**

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: wire zustand world store and rAF sim loop"
```

---

### Task 6: MapLibre stage + tractor/container glyphs

**Files:**
- Create: `src/map/basemapStyle.ts`, `src/map/MapStage.tsx`, `src/map/VehicleMarker.tsx`, `src/map/RouteLayer.tsx`, `src/components/glyphs/TractorGlyph.tsx`, `src/components/glyphs/IsoContainer.tsx`
- Modify: `src/App.tsx` / shell (minimal host div OK)
- Test: glyph unit smoke (render SVG) optional; manual map verify

**Interfaces:**
- Produces: `<MapStage />` init map at center `[4.055, 51.955]` zoom `13.5`, style with Esri World Imagery raster source:
  - tiles `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
  - attribution Esri
- Optional overlay source OSM raster, opacity toggled from UI later (default off or 0.35)
- Sync markers from `world.vehicles`; click → `ui.select({type:'vehicle', id})`
- Selected mission route as GeoJSON line layer

- [ ] **Step 1: Implement glyphs**

`TractorGlyph`: SVG top-down cab + chassis; prop `hasContainer` embeds `IsoContainer` (20/40 aspect). Props: `statusColor`, `headingDeg`, `size`.

- [ ] **Step 2: MapStage**

Use `maplibre-gl/dist/maplibre-gl.css`. Keep map instance in ref; update marker DOM positions on store subscribe. Do **not** unmount map when switching views.

- [ ] **Step 3: Manual verify**

`npm run dev` — satellite imagery loads, 16 tractors visible, they drift over time.

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: add MapLibre Maasvlakte stage and vehicle glyphs"
```

---

### Task 7: App shell (top bar, rail, inspector)

**Files:**
- Create: `src/components/shell/AppShell.tsx`, `TopBar.tsx`, `LeftRail.tsx`, `Inspector.tsx`
- Modify: `src/App.tsx`, locales
- Test: manual UI

**Interfaces:**
- `activeView: 'dashboard' | 'map' | 'vehicles' | 'missions' | 'incidents'`
- TopBar: brand, site, sim clock (`world.simTimeSec` → HH:MM:SS), speed buttons, auto-dispatch toggle, VI|EN
- LeftRail badges: open incident count
- Inspector: switches on selection type; default site blurb

- [ ] **Step 1: Implement layout CSS grid**

`grid-template-columns: var(--rail-w) 1fr var(--inspector-w); grid-template-rows: 52px 1fr;` Map fills center cell `position:absolute; inset:0`.

- [ ] **Step 2: Wire i18n strings for all chrome**

- [ ] **Step 3: Verify shell + map coexist; language toggle works**

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: add map-first SOC shell with bilingual chrome"
```

---

### Task 8: Dashboard HUD + Vehicle view

**Files:**
- Create: `src/components/views/DashboardHud.tsx`, `VehicleView.tsx`
- Modify: `AppShell`, locales, inspector vehicle panel actions

**Interfaces:**
- Dashboard KPIs derived from world: total, running, available, charging, error, active missions (`!delivered && !cancelled`), open incidents
- KPI click → `setVehicleStatusFilter` / focus incidents
- VehicleView: list + filters; actions Hold / Release / Recall

- [ ] **Step 1: Implement KPI computations in pure helper `src/domain/selectors.ts`**

```ts
export function fleetKpis(world: WorldState) { /* counts */ }
```

Add unit test for counts on `createWorld(42)`.

- [ ] **Step 2: HUD + VehicleView UI**

- [ ] **Step 3: Verify KPI numbers match list filters; hold freezes vehicle**

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: add dashboard KPIs and vehicle status view"
```

---

### Task 9: Mission view + create/assign flows

**Files:**
- Create: `src/components/views/MissionView.tsx`, `src/components/forms/CreateMissionForm.tsx`
- Modify: store actions, locales, map route highlight

**Interfaces:**
- List missions with UI pipeline Pending → Loading → In Transit → Delivered (map `assigned`→Pending/Loading boundary; `unloading`→In Transit visually or small Unloading label — match spec: fold into four labels)
- Form: select free container, pickup node, dropoff node, optional vehicle
- Assign / Reassign / Cancel buttons

- [ ] **Step 1: Store tests for createMission**

```ts
it('createMission adds pending mission', () => {
  useSimStore.getState().reset(1)
  const before = useSimStore.getState().world.missions.length
  useSimStore.getState().createMission({
    containerId: '...',
    pickupNodeId: 'stack_1',
    dropoffNodeId: 'gate_main',
  })
  expect(useSimStore.getState().world.missions.length).toBe(before + 1)
})
```

Use real ids from seeded world.

- [ ] **Step 2: Build UI + highlight route on select**

- [ ] **Step 3: Manual: create mission, assign, watch tractor path on map**

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: add mission board and dispatch form"
```

---

### Task 10: Incident center + spawn polish

**Files:**
- Create: `src/components/views/IncidentView.tsx`
- Modify: `spawners.ts`, map pulse styling, locales, inspector

**Interfaces:**
- List sorted by severity then age; Ack / Resolve(+action)
- Resolving `low_battery` can trigger `recallToCharge`
- Map: CSS pulse ring on vehicles with open incidents

- [ ] **Step 1: Test resolve clears status**

```ts
it('resolveIncident marks resolved', () => {
  useSimStore.getState().reset(99)
  // force-push an open incident if seed lacks one
  const id = useSimStore.getState().debugAddIncident({ type: 'obstacle', severity: 'medium' })
  useSimStore.getState().ackIncident(id)
  useSimStore.getState().resolveIncident(id, 'clear_path')
  expect(useSimStore.getState().world.incidents.find((i) => i.id === id)!.status).toBe('resolved')
})
```

- [ ] **Step 2: Incident UI + map pulse**

- [ ] **Step 3: Verify demo checklist from spec §8**

- [ ] **Step 4: Commit**

```bash
git commit -am "feat: add incident center and map alert pulses"
```

---

### Task 11: Visual polish + README + final verification

**Files:**
- Modify: CSS transitions, empty states, marker scale by zoom if needed
- Create: `README.md` (run instructions, MapLibre/Esri attribution, demo script)
- Ensure `npm run build` succeeds

- [ ] **Step 1: Polish motion** — inspector fade, KPI subtle transitions, incident badge pulse (2–3 intentional motions total beyond vehicle motion)

- [ ] **Step 2: README** with `npm install && npm run dev`, language toggle, suggested 2-minute pitch path

- [ ] **Step 3: Full verify**

```bash
npm test
npm run build
npm run dev
```

Walk spec checklist §8 end-to-end.

- [ ] **Step 4: Commit**

```bash
git commit -am "docs: add README and finish demo polish"
```

---

## Spec coverage self-review

| Spec item | Task |
|-----------|------|
| Dashboard KPIs | 8 |
| Live Map real tiles + click | 6–7 |
| Vehicle status + telemetry/actions | 8 |
| Mission FSM + create/assign/ETA | 3–4, 9 |
| Incident types + ack/resolve | 4, 10 |
| Map-first shell | 7 |
| VI/EN | 1, 7 |
| Client-only tick + speed | 4–5 |
| Anti-slop glyphs | 6 |
| Maasvlakte site | 2, 6 |
| Auto + manual dispatch | 4, 9 |

**Placeholder scan:** none intentional.  
**Type consistency:** single `WorldState` in `useSimStore`; mission statuses match `domain/types.ts` across FSM, seed, UI mappers.

---

## Execution handoff

Plan complete and saved to `docs/superpowers/plans/2026-08-11-yardlink-soc-simulator.md`. Two execution options:

**1. Subagent-Driven (recommended)** — fresh subagent per task, review between tasks  
**2. Inline Execution** — execute tasks in this session with checkpoints

Which approach?
