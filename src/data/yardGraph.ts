import type { YardGraph, YardNode } from '../domain/types'

function node(id: string, kind: YardNode['kind'], lng: number, lat: number): YardNode {
  return { id, kind, lng, lat }
}

function edge(
  from: string,
  to: string,
  nodes: Record<string, YardNode>,
): YardGraph['edges'][number] {
  const a = nodes[from]
  const b = nodes[to]
  return { from, to, coordinates: [[a.lng, a.lat], [b.lng, b.lat]] }
}

const nodes: Record<string, YardNode> = {
  quay_a: node('quay_a', 'quay', 4.045, 51.965),
  quay_b: node('quay_b', 'quay', 4.058, 51.963),
  stack_1: node('stack_1', 'stack', 4.052, 51.958),
  stack_2: node('stack_2', 'stack', 4.062, 51.955),
  stack_3: node('stack_3', 'stack', 4.038, 51.952),
  gate_main: node('gate_main', 'gate', 4.075, 51.948),
  charger_1: node('charger_1', 'charger', 4.068, 51.951),
  charger_2: node('charger_2', 'charger', 4.048, 51.961),
  repair_1: node('repair_1', 'repair', 4.033, 51.958),
  junction_n: node('junction_n', 'junction', 4.052, 51.961),
  junction_s: node('junction_s', 'junction', 4.055, 51.953),
  junction_w: node('junction_w', 'junction', 4.042, 51.955),
  junction_e: node('junction_e', 'junction', 4.068, 51.958),
}

const edges = [
  edge('quay_a', 'junction_n', nodes),
  edge('quay_b', 'junction_n', nodes),
  edge('junction_n', 'stack_1', nodes),
  edge('junction_n', 'stack_2', nodes),
  edge('junction_n', 'junction_e', nodes),
  edge('junction_n', 'charger_2', nodes),
  edge('stack_1', 'junction_s', nodes),
  edge('stack_2', 'junction_s', nodes),
  edge('stack_3', 'junction_w', nodes),
  edge('junction_w', 'junction_s', nodes),
  edge('junction_w', 'repair_1', nodes),
  edge('junction_s', 'gate_main', nodes),
  edge('junction_s', 'charger_1', nodes),
  edge('junction_e', 'stack_2', nodes),
  edge('junction_e', 'charger_1', nodes),
  edge('charger_1', 'gate_main', nodes),
]

function neighbors(id: string): string[] {
  const out = new Set<string>()
  for (const e of edges) {
    if (e.from === id) out.add(e.to)
    if (e.to === id) out.add(e.from)
  }
  return [...out]
}

export const yardGraph: YardGraph = { nodes, edges, neighbors }
