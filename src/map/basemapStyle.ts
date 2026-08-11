import type { StyleSpecification } from 'maplibre-gl'

const ESRI_ATTRIBUTION =
  'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'

const OSM_ATTRIBUTION = '© OpenStreetMap contributors'

export const MAP_CENTER: [number, number] = [4.055, 51.955]
export const MAP_ZOOM = 13.5

export const ESRI_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

export const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

export function createBasemapStyle(osmOpacity = 0): StyleSpecification {
  return {
    version: 8,
    sources: {
      esri: {
        type: 'raster',
        tiles: [ESRI_TILES],
        tileSize: 256,
        attribution: ESRI_ATTRIBUTION,
      },
      osm: {
        type: 'raster',
        tiles: [OSM_TILES],
        tileSize: 256,
        attribution: OSM_ATTRIBUTION,
      },
    },
    layers: [
      { id: 'esri', type: 'raster', source: 'esri' },
      {
        id: 'osm',
        type: 'raster',
        source: 'osm',
        paint: { 'raster-opacity': osmOpacity },
      },
    ],
  }
}

import type { Map as MaplibreMap } from 'maplibre-gl'

export function setOsmOverlayOpacity(map: MaplibreMap, opacity: number) {
  if (map.getLayer('osm')) {
    map.setPaintProperty('osm', 'raster-opacity', opacity)
  }
}
