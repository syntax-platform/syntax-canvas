import { useState } from 'react'
import { LessonGraph } from './graph'

/** The graph and its slider, kept from the original lesson. The point slides along the distance. */
export function LessonDistanceGraph() {
  const [distance, setDistance] = useState(4)
  return (
    <div className="sx-lesson-graph" data-testid="lesson-graph">
      <LessonGraph
        scene={{
          xMin: 0,
          xMax: 10,
          yMin: -1,
          yMax: 2,
          showGrid: false,
          showAxisNumbers: true,
          segments: [{ from: [0, 0], to: [distance, 0], color: 'blue', width: 3 }],
        }}
        draggablePoints={[
          {
            id: 'distance',
            x: distance,
            y: 0,
            label: 'distance',
            direction: 'horizontal',
            constrain: (nx) => [Math.min(10, Math.max(0, nx)), 0],
          },
        ]}
        onDragPoint={(_id, next) => setDistance(next)}
        caption={`${distance} along the line`}
      />
    </div>
  )
}
