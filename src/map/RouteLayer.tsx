import type { GeoJSONSource, Map as MaplibreMap } from 'maplibre-gl'

const SOURCE_ID = 'selected-route'
const LAYER_ID = 'selected-route-line'

const EMPTY_ROUTE = {
  type: 'FeatureCollection' as const,
  features: [] as [],
}

export function ensureRouteLayer(map: MaplibreMap) {
  if (map.getSource(SOURCE_ID)) return

  map.addSource(SOURCE_ID, {
    type: 'geojson',
    data: EMPTY_ROUTE,
  })

  map.addLayer({
    id: LAYER_ID,
    type: 'line',
    source: SOURCE_ID,
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': '#38bdf8',
      'line-width': 4,
      'line-opacity': 0.85,
    },
  })
}

export function updateRouteLayer(map: MaplibreMap, routeCoords?: [number, number][]) {
  ensureRouteLayer(map)
  const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined
  if (!source) return

  if (!routeCoords || routeCoords.length < 2) {
    source.setData(EMPTY_ROUTE)
    return
  }

  source.setData({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: routeCoords,
        },
      },
    ],
  })
}

export function removeRouteLayer(map: MaplibreMap) {
  if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID)
  if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID)
}
