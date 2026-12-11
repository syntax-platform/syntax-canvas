/** Geometry the lesson graph draws. Carried from the original graph, without the course types. */

export type GeoColor = 'blue' | 'teal' | 'amber' | 'violet' | 'green' | 'red' | 'muted' | 'ink'

type GeoPoint = {
  id: string
  x: number
  y: number
  label?: string
  showCoords?: boolean
  color?: GeoColor
  emphasis?: boolean
  dim?: boolean
  group?: string
}

type GeoSegment = {
  from: [number, number]
  to: [number, number]
  color?: GeoColor
  dashed?: boolean
  width?: number
  label?: string
  ticks?: 1 | 2
  dim?: boolean
  group?: string
}

export type GeoLine = {
  a: number
  b: number
  c: number
  color?: GeoColor
  dashed?: boolean
  label?: string
  width?: number
  dim?: boolean
  group?: string
}

type GeoPolygon = {
  vertices: [number, number][]
  color?: GeoColor
  fillOpacity?: number
  dim?: boolean
  group?: string
}

type GeoCircle = {
  cx: number
  cy: number
  r: number
  color?: GeoColor
  dashed?: boolean
  label?: string
  dim?: boolean
  group?: string
}

type GeoRightAngle = {
  vertex: [number, number]
  dir1: [number, number]
  dir2: [number, number]
  color?: GeoColor
  dim?: boolean
  group?: string
}

type GeoRiseRun = {
  from: [number, number]
  to: [number, number]
  color?: GeoColor
  showLabels?: boolean
  dim?: boolean
  group?: string
}

export type GeoScene = {
  xMin?: number
  xMax?: number
  yMin?: number
  yMax?: number
  showGrid?: boolean
  showAxisNumbers?: boolean
  showHoverCoords?: boolean
  polygons?: GeoPolygon[]
  circles?: GeoCircle[]
  lines?: GeoLine[]
  segments?: GeoSegment[]
  riseRuns?: GeoRiseRun[]
  rightAngles?: GeoRightAngle[]
  points?: GeoPoint[]
}
