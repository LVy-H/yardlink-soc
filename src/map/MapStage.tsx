import type { Map as MaplibreMap } from 'maplibre-gl'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { Container, Vehicle, WorldState } from '../domain/types'
import { vehicleIdsWithOpenIncidents } from '../domain/selectors'
import { pathCoordinates, shortestPath } from '../sim/pathing'
import { useSimStore } from '../store/simStore'
import { useUiStore, type SelectedEntity } from '../store/uiStore'
import { createBasemapStyle, MAP_CENTER, MAP_ZOOM } from './basemapStyle'
import { updateRouteLayer } from './RouteLayer'
import { VehicleMarker } from './VehicleMarker'

type MarkerEntry = {
  marker: maplibregl.Marker
  root: Root
  el: HTMLDivElement
}

function containerLookup(containers: Container[], containerId?: string) {
  if (!containerId) return undefined
  return containers.find((c) => c.id === containerId)
}

function resolveRouteCoords(world: WorldState, selection: SelectedEntity | null): [number, number][] | undefined {
  if (!selection) return undefined

  if (selection.type === 'vehicle') {
    const vehicle = world.vehicles.find((v) => v.id === selection.id)
    return vehicle?.routeCoords
  }

  if (selection.type === 'mission') {
    const mission = world.missions.find((m) => m.id === selection.id)
    if (!mission) return undefined

    if (mission.vehicleId) {
      const vehicle = world.vehicles.find((v) => v.id === mission.vehicleId)
      if (vehicle?.routeCoords?.length) return vehicle.routeCoords
    }

    const nodeIds = shortestPath(mission.pickupNodeId, mission.dropoffNodeId)
    const coords = pathCoordinates(nodeIds)
    return coords.length >= 2 ? coords : undefined
  }

  return undefined
}

function syncVehicleMarkers(
  map: MaplibreMap,
  vehicles: Vehicle[],
  containers: Container[],
  selectedVehicleId: string | undefined,
  alertVehicleIds: Set<string>,
  registry: Map<string, MarkerEntry>,
) {
  const alive = new Set<string>()

  for (const vehicle of vehicles) {
    alive.add(vehicle.id)
    const container = containerLookup(containers, vehicle.containerId)
    let entry = registry.get(vehicle.id)

    if (!entry) {
      const el = document.createElement('div')
      el.className = 'vehicle-marker-host'
      const root = createRoot(el)
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([vehicle.position.lng, vehicle.position.lat])
        .addTo(map)
      entry = { marker, root, el }
      registry.set(vehicle.id, entry)
    } else {
      entry.marker.setLngLat([vehicle.position.lng, vehicle.position.lat])
    }

    entry.root.render(
      <VehicleMarker
        vehicle={vehicle}
        containerPaint={container?.paint}
        containerSize={container?.isoSize}
        selected={vehicle.id === selectedVehicleId}
        hasOpenIncident={alertVehicleIds.has(vehicle.id)}
        onClick={() => useUiStore.getState().selectEntity({ type: 'vehicle', id: vehicle.id })}
      />,
    )
  }

  for (const [id, entry] of registry) {
    if (!alive.has(id)) {
      entry.root.unmount()
      entry.marker.remove()
      registry.delete(id)
    }
  }
}

export function MapStage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MaplibreMap | null>(null)
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map())
  const mapReadyRef = useRef(false)
  const [mapReady, setMapReady] = useState(false)

  const vehicles = useSimStore((s) => s.world.vehicles)
  const containers = useSimStore((s) => s.world.containers)
  const incidents = useSimStore((s) => s.world.incidents)
  const selection = useUiStore((s) => s.selection)
  const alertVehicleIds = useMemo(() => vehicleIdsWithOpenIncidents(incidents), [incidents])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: createBasemapStyle(0),
      center: MAP_CENTER,
      zoom: MAP_ZOOM,
      attributionControl: false,
    })

    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    mapRef.current = map

    map.on('load', () => {
      mapReadyRef.current = true
      setMapReady(true)
      const world = useSimStore.getState().world
      const sel = useUiStore.getState().selection
      syncVehicleMarkers(
        map,
        world.vehicles,
        world.containers,
        sel?.type === 'vehicle' ? sel.id : undefined,
        vehicleIdsWithOpenIncidents(world.incidents),
        markersRef.current,
      )
      updateRouteLayer(map, resolveRouteCoords(world, sel))
    })

    return () => {
      mapReadyRef.current = false
      setMapReady(false)
      for (const entry of markersRef.current.values()) {
        entry.root.unmount()
        entry.marker.remove()
      }
      markersRef.current.clear()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    syncVehicleMarkers(
      map,
      vehicles,
      containers,
      selection?.type === 'vehicle' ? selection.id : undefined,
      alertVehicleIds,
      markersRef.current,
    )
  }, [vehicles, containers, selection, mapReady, alertVehicleIds])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    const world = useSimStore.getState().world
    updateRouteLayer(map, resolveRouteCoords(world, selection))
  }, [selection, vehicles, mapReady])

  return <div ref={containerRef} className="map-stage" data-testid="map-stage" />
}
