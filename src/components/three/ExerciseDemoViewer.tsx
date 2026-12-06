/**
 * Exercise execution demo (lazy chunk). Plays a named clip from a rigged GLB/GLTF model.
 * Used only when an exercise has a reviewed, licensed asset (demo3d.availability === 'available').
 * The clip must exist in the file — we never fall back to another animation.
 */
import { useEffect, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { Bounds, OrbitControls, useAnimations, useGLTF } from '@react-three/drei'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { LoopRepeat } from 'three'

export interface DemoState {
  playing: boolean
  speed: number
  /** Incremented to restart the clip. */
  restartToken: number
}

interface Props {
  modelUrl: string
  clipName: string
  state: DemoState
  onClipMissing: (available: string[]) => void
  onReady?: () => void
}

function Model({ modelUrl, clipName, state, onClipMissing, onReady }: Props) {
  const gltf = useGLTF(modelUrl)
  // Skeleton-aware clone: the cached GLTF scene is shared and must not be mutated
  const scene = useMemo(() => cloneSkinned(gltf.scene), [gltf.scene])
  const { actions, names, mixer } = useAnimations(gltf.animations, scene)

  useEffect(() => {
    if (!names.includes(clipName)) onClipMissing(names)
    else onReady?.()
  }, [names, clipName, onClipMissing, onReady])

  const action = actions[clipName]
  useEffect(() => {
    if (!action) return
    action.reset().setLoop(LoopRepeat, Infinity).play()
    return () => {
      action.stop()
    }
  }, [action, state.restartToken])

  useEffect(() => {
    if (action) action.paused = !state.playing
  }, [action, state.playing])

  useEffect(() => {
    mixer.timeScale = state.speed
  }, [mixer, state.speed])

  useEffect(() => () => void mixer.stopAllAction(), [mixer])

  return <primitive object={scene} />
}

export default function ExerciseDemoViewer(props: Props) {
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'low-power', alpha: true }} camera={{ fov: 35, position: [0, 1.2, 3.2] }} aria-hidden="true">
      <hemisphereLight args={['#ffffff', '#1b1d18', 1]} />
      <directionalLight position={[2, 3, 3]} intensity={1.5} />
      <Bounds fit clip observe margin={1.2}>
        <Model {...props} />
      </Bounds>
      <OrbitControls makeDefault enablePan={false} />
    </Canvas>
  )
}
