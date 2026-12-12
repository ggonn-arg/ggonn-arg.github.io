import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import official from '../public/media/gonix-mark.svg?raw'

function normal(from: Vector2, to: Vector2) {
  const tangent = to.clone().sub(from).normalize()
  return new Vector2(-tangent.y, tangent.x)
}

function roundedOutline(points: Vector2[], radius: number) {
  const shape = new Shape()
  const left = normal(points[0], points[1])
  shape.moveTo(points[0].x + left.x * radius, points[0].y + left.y * radius)

  // Trace the two sides of the original SVG stroke with round joins and caps.
  for (const side of [points, [...points].reverse()]) {
    for (let i = 1; i < side.length - 1; i++) {
      const point = side[i]
      const incoming = normal(side[i - 1], point)
      const outgoing = normal(point, side[i + 1])
      if (incoming.cross(outgoing) < 0) {
        shape.lineTo(point.x + incoming.x * radius, point.y + incoming.y * radius)
        shape.absarc(point.x, point.y, radius, incoming.angle(), outgoing.angle(), true)
      } else {
        const corner = incoming.clone().add(outgoing).multiplyScalar(radius / (1 + incoming.dot(outgoing))).add(point)
        shape.lineTo(corner.x, corner.y)
      }
    }
    const end = side[side.length - 1]
    const cap = normal(side[side.length - 2], end)
    shape.lineTo(end.x + cap.x * radius, end.y + cap.y * radius)
    shape.absarc(end.x, end.y, radius, cap.angle(), cap.angle() - Math.PI, true)
  }
  shape.closePath()
  return shape
}

export function createMarkGeometry() {
  // Keep the source SVG verbatim and normalize its decorative fill for SVGLoader.
  const document = new DOMParser().parseFromString(official, 'image/svg+xml')
  const [tileSource, glyphSource] = document.querySelectorAll('path')
  if (!tileSource || !glyphSource) return null
  tileSource.setAttribute('fill', '#fff')
  const radius = Number(glyphSource.getAttribute('stroke-width')) / 2
  const [tile, glyph] = new SVGLoader().parse(new XMLSerializer().serializeToString(document)).paths
  const tileShape = tile?.toShapes()[0]
  if (!tileShape || !glyph || !radius) return null
  const glyphShapes = glyph.subPaths.map((path) => roundedOutline(path.getPoints(24), radius))

  const base = new ExtrudeGeometry(tileShape, {
    depth: 8.5, curveSegments: 26, bevelEnabled: true, bevelSegments: 5, bevelSize: .92, bevelThickness: 1.2,
  })
  base.translate(-32, -32, -4.25)
  const symbol = glyphShapes.map((shape) => {
    const geometry = new ExtrudeGeometry(shape, {
      depth: 1.35, curveSegments: 12, bevelEnabled: true, bevelSegments: 3, bevelSize: .18, bevelThickness: .3,
    })
    geometry.translate(-32, -32, 5.4)
    return geometry
  })
  return { base, symbol }
}
