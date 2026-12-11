import { useState } from 'react'
import type { DraggablePointSpec } from './graph/math'
import type { GeoScene } from './graph/geoTypes'
import { LessonGraph } from './graph'
import { LessonDistanceGraph } from './LessonDistance'

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

function MotionGraph({
  scene,
  point,
  caption,
  onDrag,
}: {
  scene: GeoScene
  point: DraggablePointSpec
  caption: string
  onDrag: (x: number, y: number) => void
}) {
  return (
    <div className="sx-lesson-graph" data-testid="lesson-graph">
      <LessonGraph
        scene={scene}
        draggablePoints={[point]}
        onDragPoint={(_id, x, y) => onDrag(x, y)}
        caption={caption}
      />
    </div>
  )
}

/** A trip of 10 in 2 is an average speed of 5. The point changes that speed. */
function AverageSpeedGraph() {
  const [distance, setDistance] = useState(10)
  const speed = distance / 2
  return (
    <MotionGraph
      caption={`${distance} in 2, average speed ${speed}`}
      onDrag={(_x, y) => setDistance(y)}
      point={{
        id: 'speed',
        x: 2,
        y: distance,
        label: 'speed',
        direction: 'vertical',
        constrain: (_nx, ny) => [2, clamp(Math.round(ny / 2) * 2, 2, 12)],
      }}
      scene={{
        xMin: 0,
        xMax: 6,
        yMin: 0,
        yMax: 14,
        showGrid: false,
        showAxisNumbers: true,
        segments: [{ from: [0, 0], to: [2, distance], color: 'blue', width: 3 }],
      }}
    />
  )
}

/** Steepness is how much the line rises for the same step across. */
function SteepnessGraph() {
  const [rise, setRise] = useState(4)
  return (
    <MotionGraph
      caption={`Rises ${rise} for the same step across`}
      onDrag={(_x, y) => setRise(y)}
      point={{
        id: 'rise',
        x: 4,
        y: rise,
        label: 'rise',
        direction: 'vertical',
        constrain: (_nx, ny) => [4, clamp(Math.round(ny), 0, 8)],
      }}
      scene={{
        xMin: 0,
        xMax: 6,
        yMin: -1,
        yMax: 9,
        showGrid: false,
        showAxisNumbers: true,
        segments: [
          { from: [0, 0], to: [4, 2], color: 'muted', width: 2 },
          { from: [0, 0], to: [4, rise], color: 'blue', width: 3 },
        ],
      }}
    />
  )
}

/** A peak is where the path stops rising and starts falling. */
function TurningPointGraph() {
  const [peak, setPeak] = useState(4)
  return (
    <MotionGraph
      caption={`The peak is at ${peak}`}
      onDrag={(x) => setPeak(x)}
      point={{
        id: 'peak',
        x: peak,
        y: 4,
        label: 'peak',
        direction: 'horizontal',
        constrain: (nx) => [clamp(Math.round(nx), 1, 7), 4],
      }}
      scene={{
        xMin: 0,
        xMax: 8,
        yMin: -1,
        yMax: 6,
        showGrid: false,
        showAxisNumbers: true,
        segments: [
          { from: [0, 0], to: [peak, 4], color: 'blue', width: 3 },
          { from: [peak, 4], to: [8, 0], color: 'blue', width: 3 },
        ],
      }}
    />
  )
}

/** The area under a speed of 2 is the distance. */
function AreaGraph() {
  const [time, setTime] = useState(4)
  return (
    <MotionGraph
      caption={`Area ${time * 2}, the distance`}
      onDrag={(x) => setTime(x)}
      point={{
        id: 'area',
        x: time,
        y: 2,
        label: 'area',
        direction: 'horizontal',
        constrain: (nx) => [clamp(Math.round(nx), 1, 8), 2],
      }}
      scene={{
        xMin: 0,
        xMax: 10,
        yMin: -1,
        yMax: 4,
        showGrid: false,
        showAxisNumbers: true,
        polygons: [
          {
            vertices: [
              [0, 0],
              [time, 0],
              [time, 2],
              [0, 2],
            ],
            color: 'blue',
            fillOpacity: 0.2,
          },
        ],
        segments: [{ from: [0, 2], to: [time, 2], color: 'blue', width: 3 }],
      }}
    />
  )
}

/** A later speed above the start is acceleration. */
function AccelerationGraph() {
  const [later, setLater] = useState(4)
  return (
    <MotionGraph
      caption={later > 1 ? 'The speed is increasing' : 'The speed is not increasing'}
      onDrag={(_x, y) => setLater(y)}
      point={{
        id: 'later',
        x: 6,
        y: later,
        label: 'speed',
        direction: 'vertical',
        constrain: (_nx, ny) => [6, clamp(Math.round(ny), 1, 6)],
      }}
      scene={{
        xMin: 0,
        xMax: 8,
        yMin: 0,
        yMax: 7,
        showGrid: false,
        showAxisNumbers: true,
        segments: [{ from: [0, 1], to: [6, later], color: 'blue', width: 3 }],
      }}
    />
  )
}

/** A bend lifts the middle of the path. Flat when the middle sits on the line. */
function BendGraph() {
  const [bend, setBend] = useState(3)
  return (
    <MotionGraph
      caption={bend === 0 ? 'A flat line' : `A path that bends, ${bend} high`}
      onDrag={(_x, y) => setBend(y)}
      point={{
        id: 'bend',
        x: 4,
        y: bend,
        label: 'bend',
        direction: 'vertical',
        constrain: (_nx, ny) => [4, clamp(Math.round(ny), 0, 5)],
      }}
      scene={{
        xMin: 0,
        xMax: 8,
        yMin: -1,
        yMax: 6,
        showGrid: false,
        showAxisNumbers: true,
        segments: [
          { from: [0, 0], to: [4, bend], color: 'blue', width: 3 },
          { from: [4, bend], to: [8, 0], color: 'blue', width: 3 },
        ],
      }}
    />
  )
}

/** Distance along one path. Speed and the bend are the same trip. */
function OneTripGraph() {
  const [along, setAlong] = useState(4)
  return (
    <MotionGraph
      caption={`One trip, ${along} along the path`}
      onDrag={(x) => setAlong(x)}
      point={{
        id: 'along',
        x: along,
        y: along <= 4 ? (along / 4) * 3 : 3 + ((along - 4) / 4) * -2,
        label: 'distance',
        direction: 'horizontal',
        constrain: (nx) => {
          const x = clamp(Math.round(nx), 0, 8)
          const y = x <= 4 ? (x / 4) * 3 : 3 + ((x - 4) / 4) * -2
          return [x, y]
        },
      }}
      scene={{
        xMin: 0,
        xMax: 8,
        yMin: -1,
        yMax: 5,
        showGrid: false,
        showAxisNumbers: true,
        segments: [
          { from: [0, 0], to: [4, 3], color: 'blue', width: 3 },
          { from: [4, 3], to: [8, 1], color: 'blue', width: 3 },
        ],
      }}
    />
  )
}

/** The graph for one Curves in Motion lesson. Any other lesson keeps the distance slider. */
export function LessonMotion({ lessonId }: { lessonId: string | null }) {
  if (lessonId === 'cm-2') return <AverageSpeedGraph />
  if (lessonId === 'cm-3') return <SteepnessGraph />
  if (lessonId === 'cm-4') return <TurningPointGraph />
  if (lessonId === 'cm-5') return <AreaGraph />
  if (lessonId === 'cm-6') return <AccelerationGraph />
  if (lessonId === 'cm-7') return <BendGraph />
  if (lessonId === 'cm-8') return <OneTripGraph />
  return <LessonDistanceGraph />
}
