import {
  BufferAttribute, BufferGeometry, ShaderMaterial, Vector3, AdditiveBlending,
} from 'three'
import type { Material } from 'three'

const field = `
  float scatter(vec3 p) {
    p = fract(p * .3183099 + vec3(.13,.27,.51)) * 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(
      mix(mix(scatter(i),scatter(i+vec3(1,0,0)),f.x),mix(scatter(i+vec3(0,1,0)),scatter(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(scatter(i+vec3(0,0,1)),scatter(i+vec3(1,0,1)),f.x),mix(scatter(i+vec3(0,1,1)),scatter(i+vec3(1,1,1)),f.x),f.y),
      f.z);
  }
  float dissolveAt(vec3 position) {
    vec3 p = position / 29.0;
    float coarse = noise3(p * 4.8);
    float detail = noise3(p * 13.5 + vec3(3.2,8.1,4.7));
    return clamp(.46 - p.x * .22 + p.y * .21 + (coarse-.5)*.29 + (detail-.5)*.09, .035, .95);
  }
`

type Uniform = { value: number }

export function applyDissolve(material: Material, amount: Uniform, brushed = false) {
  material.customProgramCacheKey = () => brushed ? 'gonix-dissolve-brushed' : 'gonix-dissolve'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDissolve = amount
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 surfacePosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nsurfacePosition = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
      varying vec3 surfacePosition;
      uniform float uDissolve;
      ${field}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float distanceToEdge = 1.0;
      if (uDissolve > .001) {
        distanceToEdge = dissolveAt(surfacePosition) - uDissolve;
        if (distanceToEdge < 0.0) discard;
      }`)
      .replace('#include <opaque_fragment>', `
      ${brushed ? `
        vec2 plate = surfacePosition.xy / 29.0;
        float band = dot(plate, vec2(.52,.76)) + normal.x * .38 + normal.y * .19;
        float falloff = (band + .45) * 2.65;
        float softbox = exp(-falloff * falloff);
        float cobalt = smoothstep(.18,1.18,band);
        float brush = sin(plate.y * 610. + sin(plate.x * 53.)) * .004;
        outgoingLight = outgoingLight * .38 + vec3(.020,.027,.048)
          + vec3(.35,.43,.55) * softbox + vec3(.033,.094,.23) * cobalt + brush;
      ` : ''}
      if (uDissolve > .001) {
        float edge = 1. - smoothstep(.002,.071,distanceToEdge);
        float hotspot = 1. - smoothstep(.002,.018,distanceToEdge);
        outgoingLight += vec3(.08,.38,.95) * edge + vec3(.58,1.0,1.4) * hotspot * .64;
      }
      #include <opaque_fragment>`)
  }
}

function surfaceCloud(parts: BufferGeometry[], count: number) {
  const areas: number[] = []
  const vertices: Vector3[] = []
  let area = 0
  const edgeA = new Vector3()
  const edgeB = new Vector3()
  for (const part of parts) {
    const positions = part.getAttribute('position')
    for (let i = 0; i < positions.count; i += 3) {
      const a = new Vector3().fromBufferAttribute(positions, i)
      const b = new Vector3().fromBufferAttribute(positions, i + 1)
      const c = new Vector3().fromBufferAttribute(positions, i + 2)
      edgeA.subVectors(b, a)
      edgeB.subVectors(c, a)
      const weight = edgeA.cross(edgeB).length() * .5
      if (weight < .0001) continue
      area += weight * (a.z + b.z + c.z < -3 ? .37 : 1)
      areas.push(area)
      vertices.push(a, b, c)
    }
  }
  let seed = 84217
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const position = new Float32Array(count * 3)
  const attributes = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const sample = random() * area
    let low = 0
    let high = areas.length - 1
    while (low < high) {
      const mid = (low + high) >>> 1
      if (areas[mid] < sample) low = mid + 1
      else high = mid
    }
    const [a, b, c] = vertices.slice(low * 3, low * 3 + 3)
    const radius = Math.sqrt(random())
    const mix = random()
    a.clone().multiplyScalar(1 - radius).addScaledVector(b, radius * (1 - mix))
      .addScaledVector(c, radius * mix).toArray(position, i * 3)
    attributes.set([random(), random(), random()], i * 3)
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(position, 3))
    .setAttribute('aVariation', new BufferAttribute(attributes, 3))
}

export function buildParticles(parts: BufferGeometry[], count: number, amount: Uniform, time: Uniform, pixelRatio: number) {
  const geometry = surfaceCloud(parts, count)
  const material = new ShaderMaterial({
    uniforms: { uDissolve: amount, uTime: time, uPixelRatio: { value: pixelRatio } },
    vertexShader: `
      uniform float uDissolve;
      uniform float uTime;
      uniform float uPixelRatio;
      attribute vec3 aVariation;
      varying float vStrength;
      varying float vColor;
      ${field}
      void main() {
        float distance = uDissolve - dissolveAt(position);
        float released = clamp(distance*1.48,0.0,1.0);
        float spread = pow(released,.78);
        vec3 random = aVariation*2.0-1.0;
        vec3 radial = normalize(vec3(position.xy,position.z+1.0) + random*9.0);
        vec3 travel = radial*(15.0 + aVariation.x*21.0) + vec3(25.,-13.,9.) + random*13.0;
        vec3 ripple = sin(vec3(1.1,1.35,.72)*uTime + aVariation*24.0)*3.1;
        vec3 p = position + travel*spread + ripple*spread;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((1.0 + aVariation.y*2.1)*uPixelRatio*12.0/-mv.z,1.0,5.4);
        vStrength = smoothstep(-.016,.033,distance) * (1.0-smoothstep(.58,1.03,released)) * (.31 + .63*aVariation.z);
        vColor = aVariation.x;
      }
    `,
    fragmentShader: `
      varying float vStrength;
      varying float vColor;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.0;
        float mask = 1.0 - smoothstep(.23,1.0,r);
        if (vStrength < .009 || mask < .02) discard;
        vec3 color = mix(vec3(.16,.40,1.0),vec3(.75,.92,1.0),vColor);
        gl_FragColor = vec4(color, mask * vStrength);
      }
    `,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  return { geometry, material }
}
