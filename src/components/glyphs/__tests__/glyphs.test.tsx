import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IsoContainer } from '../IsoContainer'
import { TractorGlyph } from '../TractorGlyph'

describe('vehicle glyphs', () => {
  it('renders ISO container SVG silhouette', () => {
    const { container } = render(<IsoContainer isoSize={40} paint="#c0392b" />)
    const svg = container.querySelector('svg')
    expect(svg).toBeTruthy()
    expect(svg?.querySelectorAll('rect').length).toBeGreaterThan(1)
    expect(container.textContent).not.toMatch(/container/i)
  })

  it('renders tractor cab and chassis SVG', () => {
    const { container } = render(
      <TractorGlyph statusColor="#22c55e" hasContainer containerSize={20} containerPaint="#2980b9" />,
    )
    const svg = container.querySelector('svg')
    expect(svg).toBeTruthy()
    expect(svg?.querySelectorAll('rect').length).toBeGreaterThan(2)
    expect(svg?.querySelectorAll('ellipse').length).toBeGreaterThan(0)
  })
})

vi.mock('maplibre-gl', () => {
  class MockMarker {
    setLngLat = vi.fn().mockReturnThis()
    addTo = vi.fn().mockReturnThis()
    remove = vi.fn()
  }

  class MockMap {
    on = vi.fn()
    addControl = vi.fn()
    remove = vi.fn()
    getSource = vi.fn()
    getLayer = vi.fn()
    addSource = vi.fn()
    addLayer = vi.fn()
    removeLayer = vi.fn()
    removeSource = vi.fn()
  }

  return {
    default: {
      Map: MockMap,
      Marker: MockMarker,
      AttributionControl: vi.fn(),
    },
  }
})

describe('MapStage', () => {
  it('mounts without crashing', async () => {
    const { MapStage } = await import('../../../map/MapStage')
    render(<MapStage />)
    expect(screen.getByTestId('map-stage')).toBeInTheDocument()
  })
})
