import { useRef, useMemo, useEffect, Suspense, Component } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, Float, Environment } from '@react-three/drei'
import * as THREE                      from 'three'
import { useAudioData }               from '../context/AudioVisualizerBridge'

// ── Mobile camera setup ───────────────────────────────────────────────────────
// Portrait mobile has a narrow aspect ratio (~0.46) which crops the wide logo.
// Pull the camera back and widen FOV so the full model is always in frame.
function MobileCameraFOV() {
  const { camera } = useThree()
  useEffect(() => {
    const update = () => {
      const mobile = window.innerWidth < 768
      camera.fov = mobile ? 68 : 50
      camera.position.z = mobile ? 9 : 6
      camera.updateProjectionMatrix()
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [camera])
  return null
}

// ── Mouse tracker ─────────────────────────────────────────────────────────────
function MouseTracker({ mouseRef }) {
  const { size } = useThree()
  useEffect(() => {
    const h = (e) => {
      mouseRef.current.x =  (e.clientX / size.width)  * 2 - 1
      mouseRef.current.y = -(e.clientY / size.height)  * 2 + 1
    }
    window.addEventListener('mousemove', h)
    return () => window.removeEventListener('mousemove', h)
  }, [size, mouseRef])
  return null
}

// ── Audio bridge (calls tick every frame) ─────────────────────────────────────
function AudioBridge({ tick }) {
  useFrame((s) => tick(s.clock.elapsedTime))
  return null
}


// ── Custom shader grid ────────────────────────────────────────────────────────
// Each frequency band drives a distinct visual property:
//   uHighFreq → fine vertex shiver (fast oscillation = treble energy)
//   uMid      → radial ripple amplitude + speed (melodic/harmonic content)
//   uBass     → whole-grid scale breathe (low-end weight)
//   uKick     → sharp outward shockwave from centre (transient hit)
const GRID_VERT = /* glsl */`
  uniform float uTime;
  uniform float uHighFreq;
  uniform float uBass;
  uniform float uMid;
  uniform float uKick;
  varying float vDistort;
  varying float vDist;
  varying float vBand;   // 0=bass zone, 0.5=mid zone, 1=treble zone

  void main() {
    vec3 pos = position;

    // ── Spectrum mapping: Z position selects which frequency band lifts this row.
    // Grid spans Z = -16 to +16. We normalise to 0..1 and use it to blend bands.
    // t=0 (back, far from camera) → bass
    // t=0.5 (centre)              → mid
    // t=1 (front, near camera)    → treble
    float t    = clamp((pos.z + 16.0) / 32.0, 0.0, 1.0);
    vBand      = t;

    // Each band's amplitude — Gaussian weights so bands don't hard-cut
    float wBass   = exp(-pow((t - 0.0) * 3.5, 2.0));
    float wMid    = exp(-pow((t - 0.5) * 3.5, 2.0));
    float wHigh   = exp(-pow((t - 1.0) * 3.5, 2.0));

    // Per-band displacement: undulate across X so each "slice" looks like a waveform
    float bassD  = sin(pos.x * 0.8 + uTime * 1.4) * uBass  * 2.4 * wBass;
    float midD   = sin(pos.x * 1.6 + uTime * 2.2) * uMid   * 1.6 * wMid
                 + sin(pos.x * 3.2 + uTime * 3.1) * uMid   * 0.7 * wMid;
    float highD  = sin(pos.x * 5.0 + uTime * 6.0) * uHighFreq * 0.9 * wHigh
                 + cos(pos.x * 9.0 + uTime * 9.5) * uHighFreq * 0.45 * wHigh;

    // ── Kick shockwave travels across the whole spectrum simultaneously
    float dist   = length(pos.xz);
    float shock  = sin(dist * 5.0 - uTime * 22.0) * uKick * 1.4 * exp(-dist * 0.14);
    float heave  = uKick * 0.55 * exp(-dist * 0.06);

    float totalY = bassD + midD + highD + shock + heave;
    pos.y   += totalY;
    vDistort = abs(totalY) * 4.0;
    vDist    = dist;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const GRID_FRAG = /* glsl */`
  uniform float uBass;
  uniform float uHighFreq;
  uniform float uMid;
  uniform float uKick;
  uniform float uTime;
  varying float vDistort;
  varying float vDist;
  varying float vBand;

  void main() {
    // Colour gradient across frequency zones: blue(bass) → teal(mid) → cyan(treble)
    vec3  bassCol  = vec3(0.0, 0.44, 1.0);    // #0070FF
    vec3  midCol   = vec3(0.0, 0.72, 1.0);    // mid-blue
    vec3  highCol  = vec3(0.0, 0.95, 1.0);    // #00F3FF
    vec3  white    = vec3(0.6, 0.88, 1.0);

    vec3  col      = mix(bassCol, midCol,  clamp(vBand * 2.0,       0.0, 1.0));
    col            = mix(col,     highCol, clamp((vBand - 0.5)*2.0, 0.0, 1.0));
    // Distortion brightens toward white; kick flashes the whole grid
    col            = mix(col, white, clamp(vDistort * 0.5 + uKick * 0.8, 0.0, 1.0));

    // Brightness: each band's zone glows brighter when that band is active
    float bassGlow  = (1.0 - clamp(vBand * 2.5, 0.0, 1.0)) * uBass * 1.1;
    float midGlow   = exp(-pow((vBand - 0.5) * 4.0, 2.0))  * uMid  * 0.9;
    float highGlow  = clamp((vBand - 0.7) * 3.3, 0.0, 1.0) * uHighFreq * 0.9;

    float intensity = 0.04 + bassGlow + midGlow + highGlow + vDistort * 0.7 + uKick * 0.7;
    intensity      *= 0.88 + sin(uTime * 1.8) * 0.12;

    gl_FragColor    = vec4(col * intensity, intensity * 0.9);
  }
`

function ShaderGrid({ audioDataRef }) {
  const matRef = useRef()

  const uniforms = useMemo(() => ({
    uTime:     { value: 0 },
    uHighFreq: { value: 0 },
    uBass:     { value: 0.2 },
    uMid:      { value: 0.1 },
    uKick:     { value: 0 },
  }), [])

  useFrame((state) => {
    if (!matRef.current) return
    const { high = 0, bass = 0.2, mid = 0.1, kick = 0 } = audioDataRef?.current ?? {}
    const u = matRef.current.uniforms
    u.uTime.value      = state.clock.elapsedTime
    // Treble: fast response — grid should shiver immediately
    u.uHighFreq.value += (high - u.uHighFreq.value) * 0.25
    // Bass: slow smoothing — feels like low-end weight
    u.uBass.value     += (bass - u.uBass.value)     * 0.07
    // Mid: medium — ripple speed follows melodic movement
    u.uMid.value      += (mid  - u.uMid.value)      * 0.14
    // Kick: no smoothing on attack (snap to full value), then fast decay toward 0
    u.uKick.value = kick > u.uKick.value
      ? kick                                    // instant attack
      : u.uKick.value + (kick - u.uKick.value) * 0.28  // fast decay
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.8, 0]}>
      <planeGeometry args={[32, 32, 64, 64]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={GRID_VERT}
        fragmentShader={GRID_FRAG}
        uniforms={uniforms}
        wireframe
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

// ── Frequency ring ────────────────────────────────────────────────────────────
function FrequencyRing({ audioDataRef }) {
  const meshRefs = useRef([])
  const BAR_COUNT = 56
  const RADIUS    = 1.7

  useFrame((state) => {
    const t  = state.clock.elapsedTime
    const { energy = 0.5, high = 0, bass = 0.2, kick = 0 } = audioDataRef?.current ?? {}

    meshRefs.current.forEach((mesh, i) => {
      if (!mesh) return
      const angle  = (i / BAR_COUNT) * Math.PI * 2
      const wave   = Math.sin(t * 3.2 + i * 0.42) * 0.5 + 0.5
      const height = 0.05 + wave * 0.14 * energy + high * 0.22 * Math.abs(Math.sin(i * 0.8)) + kick * 0.12

      mesh.scale.y     = height * 14
      mesh.position.x  = Math.cos(angle) * RADIUS
      mesh.position.z  = Math.sin(angle) * RADIUS
      mesh.rotation.y  = -angle

      if (mesh.material) {
        const t2 = wave * (0.5 + bass * 0.5)
        mesh.material.emissiveIntensity = 0.9 + t2 * 2.2 + kick * 2.5
        // Cyan on peaks, blue at rest
        const hue = 0.575 + wave * 0.04
        mesh.material.color.setHSL(hue, 1, 0.55)
        mesh.material.emissive.setHSL(hue, 1, 0.55)
      }
    })
  })

  return (
    <group>
      {[...Array(BAR_COUNT)].map((_, i) => (
        <mesh key={i} ref={(el) => { meshRefs.current[i] = el }}>
          <boxGeometry args={[0.022, 0.1, 0.022]} />
          <meshStandardMaterial
            color="#0070FF"
            emissive="#0070FF"
            emissiveIntensity={1}
            metalness={1}
            roughness={0}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Logo: shared rotation + audio scale ──────────────────────────────────────
function useLogoAnimation(mouseRef, audioDataRef) {
  const groupRef = useRef()
  const emitRef  = useRef([])  // collect material refs for emissive update

  useFrame((state) => {
    if (!groupRef.current) return
    const t = state.clock.elapsedTime
    const { high = 0, bass = 0.05, kick = 0 } = audioDataRef?.current ?? {}

    // Sway ±25° — never shows back
    groupRef.current.rotation.y = Math.sin(t * 0.4) * 0.44

    // Mouse parallax
    const tx = (mouseRef.current.y ?? 0) * 0.15
    const tz = (mouseRef.current.x ?? 0) * 0.15
    groupRef.current.rotation.x += (tx - groupRef.current.rotation.x) * 0.05
    groupRef.current.rotation.z += (tz - groupRef.current.rotation.z) * 0.05

    // Logo scale stays fixed — only brightness reacts to audio
    groupRef.current.scale.setScalar(1.0)

    emitRef.current.forEach((mat) => {
      if (!mat) return
      // Base glow from spectral centroid (brightness), boosted by bass weight and kick flashes
      mat.emissiveIntensity = 0.15 + high * 3.5 + bass * 0.9 + kick * 1.5
      // Hue: deep blue at rest → cyan on bright/trebly → near-white flash on kick
      mat.emissive.setHSL(0.62 - high * 0.12 - kick * 0.06, 1.0, 0.4 + high * 0.35 + kick * 0.15)
    })
  })

  return { groupRef, emitRef }
}

function GLBModel({ mouseRef, audioDataRef }) {
  const { scene }              = useGLTF(import.meta.env.BASE_URL + 'logo.glb')
  const { groupRef, emitRef }  = useLogoAnimation(mouseRef, audioDataRef)

  const cloned = useMemo(() => {
    let idx = 0
    const c = scene.clone(true)
    c.traverse((child) => {
      if (!child.isMesh) return
      // Replace with a MeshStandardMaterial tuned for dark chrome:
      //   metalness=1   → fully metallic (no diffuse, only specular/env reflections)
      //   roughness=0.08 → near-mirror finish with tight specular highlights
      //   color=#111111  → very dark base so reflections pop rather than washing out
      //   envMapIntensity → controls how strongly the HDR environment reflects
      child.material = new THREE.MeshStandardMaterial({
        // Dark navy-steel base: dark enough to feel premium, light enough
        // that the environment reflections have contrast to show against
        color:             new THREE.Color(0x1a2035),
        metalness:         1.0,
        roughness:         0.05,   // near-mirror — tight specular highlights
        emissive:          new THREE.Color('#0050CC'),
        emissiveIntensity: 0.4,
        envMapIntensity:   3.5,    // strong env reflections = visible chrome look
        toneMapped:        false,
      })
      child.castShadow    = true
      child.receiveShadow = true
      emitRef.current[idx++] = child.material
    })
    return c
  }, [scene, emitRef])

  return (
    <group ref={groupRef}>
      <primitive object={cloned} scale={0.08} />
    </group>
  )
}

function ProceduralLogo({ mouseRef, audioDataRef }) {
  const { groupRef } = useLogoAnimation(mouseRef, audioDataRef)
  return (
    <group ref={groupRef}>
      <mesh castShadow>
        <icosahedronGeometry args={[1.1, 1]} />
        <meshStandardMaterial color="#050505" emissive="#0070FF" emissiveIntensity={0.4}
          metalness={0.9} roughness={0.1} toneMapped={false} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1.12, 1]} />
        <meshBasicMaterial color="#0070FF" wireframe transparent opacity={0.25} />
      </mesh>
    </group>
  )
}

class ModelErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { failed: false } }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed
      ? <ProceduralLogo mouseRef={this.props.mouseRef} audioDataRef={this.props.audioDataRef} />
      : this.props.children
  }
}

// ── Bass rings ────────────────────────────────────────────────────────────────
// Sustained bass energy expands concentric torus rings outward from origin.
// Distinct from kick (transient) — these represent the ongoing low-end weight.
function BassRings({ audioDataRef }) {
  const COUNT   = 6
  const ringsRef = useRef([])
  const phaseRef = useRef(Array.from({ length: COUNT }, (_, i) => i / COUNT))

  useFrame((state) => {
    const { bass = 0.05, kick = 0 } = audioDataRef?.current ?? {}
    // Speed scales dramatically with bass — on a drop rings race outward
    const speed = 0.3 + bass * 3.5 + kick * 2.0
    phaseRef.current = phaseRef.current.map(p => (p + speed * 0.008) % 1)

    // Max radius also scales with bass: quiet = compact, drop = rings reach the horizon
    const maxRadius = 4.0 + bass * 7.0

    ringsRef.current.forEach((mesh, i) => {
      if (!mesh) return
      const phase  = phaseRef.current[i]
      const radius = 0.4 + phase * maxRadius
      mesh.scale.setScalar(radius)
      // Opacity: brighter and more opaque at high bass — fades toward edge
      const alpha  = (1 - phase) * (0.08 + bass * 0.9 + kick * 0.5)
      if (mesh.material) {
        mesh.material.opacity = Math.max(0, Math.min(1, alpha))
        mesh.material.color.setHSL(0.62 - phase * 0.07 - bass * 0.03, 1, 0.55 + bass * 0.15)
      }
    })
  })

  return (
    <group position={[0, -2.75, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={i} ref={el => { ringsRef.current[i] = el }}>
          <ringGeometry args={[0.9, 1.0, 64]} />
          <meshBasicMaterial
            color="#0070FF"
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Mid aurora ────────────────────────────────────────────────────────────────
// Vertical ribbon planes behind the logo that wave with mid-frequency content.
// Models the melodic/harmonic layer of the music — slower, flowing movement.
const AURORA_VERT = /* glsl */`
  uniform float uTime;
  uniform float uMid;
  uniform float uBass;
  varying float vY;
  varying float vX;

  void main() {
    vec3 pos = position;
    // Horizontal sway driven by mid
    pos.x += sin(pos.y * 1.8 + uTime * (1.2 + uMid * 2.0)) * uMid * 0.6;
    pos.x += cos(pos.y * 3.1 + uTime * 0.8) * uBass * 0.2;
    vY = (pos.y + 2.0) / 4.0;   // 0..1 over height
    vX = (position.x + 1.0) / 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`
const AURORA_FRAG = /* glsl */`
  uniform float uMid;
  uniform float uHigh;
  varying float vY;
  varying float vX;

  void main() {
    // Fade at top and bottom edges
    float edge    = smoothstep(0.0, 0.15, vY) * smoothstep(1.0, 0.85, vY);
    // Colour: deep blue at base, cyan-white at peaks
    vec3  blue    = vec3(0.0, 0.35, 0.9);
    vec3  cyan    = vec3(0.0, 0.9,  1.0);
    vec3  col     = mix(blue, cyan, vY * 0.7 + uMid * 0.5 + uHigh * 0.3);
    float alpha   = edge * (0.04 + uMid * 0.18 + uHigh * 0.06);
    gl_FragColor  = vec4(col, alpha);
  }
`

function MidAurora({ audioDataRef }) {
  const RIBBONS = 5
  const matsRef = useRef([])

  const uniforms = useMemo(() => Array.from({ length: RIBBONS }, () => ({
    uTime: { value: 0 },
    uMid:  { value: 0 },
    uBass: { value: 0 },
    uHigh: { value: 0 },
  })), [])

  useFrame((state) => {
    const { mid = 0.04, bass = 0.05, high = 0 } = audioDataRef?.current ?? {}
    matsRef.current.forEach((mat) => {
      if (!mat) return
      mat.uniforms.uTime.value  = state.clock.elapsedTime
      mat.uniforms.uMid.value  += (mid  - mat.uniforms.uMid.value)  * 0.12
      mat.uniforms.uBass.value += (bass - mat.uniforms.uBass.value) * 0.07
      mat.uniforms.uHigh.value += (high - mat.uniforms.uHigh.value) * 0.20
    })
  })

  // Ribbons fanned out behind the logo
  const positions = [-2.2, -1.1, 0, 1.1, 2.2]

  return (
    <group position={[0, -0.5, -2.5]}>
      {positions.map((x, i) => (
        <mesh key={i} position={[x, 0, i * 0.15]}>
          <planeGeometry args={[1.4, 4.0, 1, 24]} />
          <shaderMaterial
            ref={el => { matsRef.current[i] = el }}
            vertexShader={AURORA_VERT}
            fragmentShader={AURORA_FRAG}
            uniforms={uniforms[i]}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Treble sparks ─────────────────────────────────────────────────────────────
// Point cloud of ~80 particles that scatter and shimmer on high-freq content.
// Represents the percussive/transient layer — hi-hats, cymbals, snare texture.
function TrebleSparks({ audioDataRef }) {
  const COUNT    = 80
  const geoRef   = useRef()
  const matRef   = useRef()

  const { positions, velocities } = useMemo(() => {
    const positions  = new Float32Array(COUNT * 3)
    const velocities = Array.from({ length: COUNT }, () => ({
      x: (Math.random() - 0.5) * 0.02,
      y: Math.random() * 0.01 + 0.002,
      z: (Math.random() - 0.5) * 0.02,
    }))
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * 7
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1
    }
    return { positions, velocities }
  }, [])

  useFrame((state) => {
    if (!geoRef.current || !matRef.current) return
    const { high = 0, snare = 0 } = audioDataRef?.current ?? {}
    const pos = geoRef.current.attributes.position.array

    for (let i = 0; i < COUNT; i++) {
      const v = velocities[i]
      // Speed scales with treble — snare bursts give a sudden scatter
      const speed = 0.5 + high * 7.0 + snare * 10.0
      pos[i * 3]     += v.x * speed
      pos[i * 3 + 1] += v.y * speed
      pos[i * 3 + 2] += v.z * speed

      // Wrap particles back into the volume
      if (pos[i * 3 + 1] > 2.5) {
        pos[i * 3]     = (Math.random() - 0.5) * 7
        pos[i * 3 + 1] = -1.5
        pos[i * 3 + 2] = (Math.random() - 0.5) * 4 - 1
      }
    }
    geoRef.current.attributes.position.needsUpdate = true

    // Point size and opacity pulse with treble
    matRef.current.size    = 0.015 + high * 0.11 + snare * 0.09
    matRef.current.opacity = 0.08 + high * 0.80 + snare * 0.55
    matRef.current.color.setHSL(0.58 - high * 0.06, 1, 0.7)
  })

  return (
    <points>
      <bufferGeometry ref={geoRef}>
        <bufferAttribute
          attach="attributes-position"
          array={positions}
          count={COUNT}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        size={0.02}
        color="#00F3FF"
        transparent
        opacity={0.15}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
        toneMapped={false}
      />
    </points>
  )
}

// ── Audio-reactive key light ──────────────────────────────────────────────────
function ReactiveLight({ audioDataRef }) {
  const keyRef  = useRef()
  const fillRef = useRef()

  useFrame((state) => {
    const t    = state.clock.elapsedTime
    const { bass = 0.2, kick = 0, energy = 0.5 } = audioDataRef?.current ?? {}
    if (keyRef.current) {
      keyRef.current.position.x = Math.sin(t * 0.3) * 4
      keyRef.current.position.z = Math.cos(t * 0.3) * 2
      keyRef.current.intensity  = 20 + bass * 120 + kick * 100
    }
    if (fillRef.current) {
      fillRef.current.intensity = 8 + energy * 60 + kick * 80
      fillRef.current.color.setHSL(0.575 + kick * 0.04, 1, 0.5)
    }
  })

  return (
    <>
      <spotLight ref={keyRef} position={[0, 5, 2]} angle={0.35} penumbra={0.8}
        intensity={60} color="#0070FF" castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight ref={fillRef} position={[0, 2, 3]} intensity={15} color="#00F3FF" />
    </>
  )
}

// ── Background orbs ───────────────────────────────────────────────────────────
function BackgroundOrbs({ audioDataRef }) {
  const groupRef = useRef()
  const matsRef  = useRef([])

  useFrame((state) => {
    const { kick = 0, energy = 0.5 } = audioDataRef?.current ?? {}
    if (groupRef.current) groupRef.current.rotation.y = state.clock.elapsedTime * 0.04
    matsRef.current.forEach((mat, i) => {
      if (mat) mat.emissiveIntensity = 1.2 + kick * 3 + Math.sin(state.clock.elapsedTime * 0.7 + i) * 0.4
    })
  })

  return (
    <group ref={groupRef}>
      {[[-5,1,-4],[5,-1,-5],[-3,3,-7],[4,2,-6],[0,-2,-5]].map(([x,y,z],i) => (
        <mesh key={i} position={[x,y,z]}>
          <sphereGeometry args={[0.08 + i * 0.03, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => { matsRef.current[i] = el }}
            color={i%2===0 ? '#0070FF' : '#00F3FF'}
            emissive={i%2===0 ? '#0070FF' : '#00F3FF'}
            emissiveIntensity={1.5}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

// ── Scene root ────────────────────────────────────────────────────────────────
export default function HeroScene({ vignetteRef }) {
  const mouseRef                = useRef({ x: 0, y: 0 })
  const { audioDataRef, tick }  = useAudioData()

  // Drive the CSS vignette overlay opacity from bass/kick
  // vignetteRef points to the DOM div in Hero — we write to its style directly
  useEffect(() => {
    let raf
    const loop = () => {
      const el = vignetteRef?.current
      if (el && audioDataRef?.current) {
        const { bass = 0.2, kick = 0 } = audioDataRef.current
        // opacity 0 = full vignette (dark edges), 1 = vignette pulled back
        // At rest (bass≈0.2) → ~0.16 opacity (dark). On kick → up to ~0.54.
        el.style.opacity = String(Math.min(1, bass * 0.6 + kick * 0.4))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [audioDataRef, vignetteRef])

  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 50 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.5 }}
        shadows
        style={{ background: 'transparent' }}
      >
        <MobileCameraFOV />
        <MouseTracker mouseRef={mouseRef} />
        <AudioBridge tick={tick} />

        <ambientLight intensity={0.06} />
        <pointLight position={[0,6,0]}   intensity={40} color="#0070FF" />
        <pointLight position={[-4,2,3]}  intensity={20} color="#00F3FF" />
        <pointLight position={[4,-1,-3]} intensity={10} color="#003388" />
        <ReactiveLight audioDataRef={audioDataRef} />

        {/* HDR environment map — provides the reflections that make chrome look metallic.
            'city' preset: blue/white office-window reflections sit perfectly on dark
            chrome with the electric-blue colour palette of the site.
            backgroundIntensity=0 keeps the skybox invisible (scene bg stays black). */}
        <Environment preset="city" backgroundIntensity={0} environmentIntensity={1.4} />

        <Suspense fallback={null}>
          <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.7}>
            <ModelErrorBoundary mouseRef={mouseRef} audioDataRef={audioDataRef}>
              <GLBModel mouseRef={mouseRef} audioDataRef={audioDataRef} />
            </ModelErrorBoundary>
          </Float>
        </Suspense>

        <ShaderGrid     audioDataRef={audioDataRef} />
        <BassRings      audioDataRef={audioDataRef} />
        <TrebleSparks   audioDataRef={audioDataRef} />
        <BackgroundOrbs audioDataRef={audioDataRef} />

      </Canvas>
    </div>
  )
}
