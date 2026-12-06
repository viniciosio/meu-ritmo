/**
 * 3D muscle map (lazy-loaded chunk). A stylized procedural mannequin with the exercise's primary
 * muscles in lime and secondary in olive. Didactic association only — not measured activation.
 */
import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { MuscleId } from '@/catalog/types'
import { BODY, CAMERA_TARGET, REGIONS, cameraPosition, type BodyPart } from './mannequin'

export const MUSCLE_COLORS = { base: '#4C5045', idle: '#5D6255', primary: '#C5F03C', secondary: '#86A32C' }

interface Props {
  primary: MuscleId[]
  secondary: MuscleId[]
  /** Target camera azimuth in radians (0 = front). */
  azimuth: number
  autoRotate: boolean
  reducedMotion: boolean
  onReady?: () => void
}

function Part({ part }: { part: BodyPart }) {
  return (
    <mesh position={part.position} rotation={part.rotation} scale={part.scale}>
      {part.shape === 'capsule' && <capsuleGeometry args={[part.size[0], part.size[1], 6, 16]} />}
      {part.shape === 'sphere' && <sphereGeometry args={[part.size[0], 24, 16]} />}
      {part.shape === 'box' && <boxGeometry args={part.size as [number, number, number]} />}
      <meshStandardMaterial color={MUSCLE_COLORS.base} roughness={0.85} metalness={0} />
    </mesh>
  )
}

/** Moves the camera to the requested azimuth (smoothly, or instantly with reduced motion). */
function CameraRig({ azimuth, autoRotate, reducedMotion }: Pick<Props, 'azimuth' | 'autoRotate' | 'reducedMotion'>) {
  const controls = useThree((s) => s.controls) as unknown as OrbitControlsImpl | null
  const invalidate = useThree((s) => s.invalidate)
  const camera = useThree((s) => s.camera)
  const goal = useRef<number | null>(null)

  useEffect(() => {
    if (!controls) return
    if (reducedMotion) {
      const [x, y, z] = cameraPosition(azimuth)
      camera.position.set(x, y, z)
      controls.update()
      invalidate()
    } else {
      goal.current = azimuth
      invalidate()
    }
  }, [azimuth, controls, camera, reducedMotion, invalidate])

  useFrame((_, delta) => {
    if (!controls) return
    const dt = Math.min(delta, 0.05) // clamp after tab resumes
    if (goal.current !== null) {
      const current = controls.getAzimuthalAngle()
      let diff = goal.current - current
      diff = Math.atan2(Math.sin(diff), Math.cos(diff)) // shortest way around
      const step = diff * (1 - Math.exp(-8 * dt)) // frame-independent damping
      const a = Math.abs(diff) < 0.002 ? goal.current : current + step
      const r = Math.hypot(camera.position.x - CAMERA_TARGET[0], camera.position.z - CAMERA_TARGET[2])
      camera.position.x = CAMERA_TARGET[0] + Math.sin(a) * r
      camera.position.z = CAMERA_TARGET[2] + Math.cos(a) * r
      controls.update()
      if (a === goal.current) goal.current = null
      invalidate()
    } else if (autoRotate && !reducedMotion) {
      const a = controls.getAzimuthalAngle() + dt * 0.6
      const r = Math.hypot(camera.position.x - CAMERA_TARGET[0], camera.position.z - CAMERA_TARGET[2])
      camera.position.x = CAMERA_TARGET[0] + Math.sin(a) * r
      camera.position.z = CAMERA_TARGET[2] + Math.cos(a) * r
      controls.update()
      invalidate()
    }
  })
  return null
}

function Scene({ primary, secondary }: Pick<Props, 'primary' | 'secondary'>) {
  const p = useMemo(() => new Set(primary), [primary])
  const s = useMemo(() => new Set(secondary), [secondary])
  return (
    <>
      <hemisphereLight args={['#ffffff', '#2a2c25', 1.1]} />
      <directionalLight position={[2, 3, 3]} intensity={1.8} />
      <directionalLight position={[-2, 2, -3]} intensity={1.1} />
      <group>
        {BODY.map((part, i) => (
          <Part key={i} part={part} />
        ))}
        {REGIONS.map((r, i) => {
          const color = p.has(r.muscle) ? MUSCLE_COLORS.primary : s.has(r.muscle) ? MUSCLE_COLORS.secondary : MUSCLE_COLORS.idle
          const active = p.has(r.muscle)
          return (
            <mesh key={i} position={r.position} scale={r.scale} userData={{ muscle: r.muscle }}>
              <sphereGeometry args={[1, 24, 16]} />
              <meshStandardMaterial color={color} roughness={active ? 0.45 : 0.75} emissive={active ? '#3d4d0c' : '#000000'} />
            </mesh>
          )
        })}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <circleGeometry args={[0.42, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} />
      </mesh>
    </>
  )
}

export default function MuscleMap3D({ primary, secondary, azimuth, autoRotate, reducedMotion, onReady }: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'low-power', alpha: true }}
      camera={{ fov: 30, near: 0.1, far: 20, position: cameraPosition(azimuth) }}
      onCreated={() => onReady?.()}
      aria-hidden="true"
    >
      <Scene primary={primary} secondary={secondary} />
      <OrbitControls makeDefault enablePan={false} enableDamping={false} minDistance={2.4} maxDistance={6} target={CAMERA_TARGET} minPolarAngle={0.35} maxPolarAngle={1.9} />
      <CameraRig azimuth={azimuth} autoRotate={autoRotate} reducedMotion={reducedMotion} />
    </Canvas>
  )
}
