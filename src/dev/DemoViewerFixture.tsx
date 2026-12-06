/**
 * DEV-ONLY test fixture (not routed in production builds). Builds a tiny animated GLB in the browser
 * with GLTFExporter — a technical cube animation, NOT an exercise — to verify the demo viewer's
 * loading, play/pause/restart/speed and the "missing clip" safeguard.
 */
import { useEffect, useState } from 'react'
import { AnimationClip, BoxGeometry, Mesh, MeshStandardMaterial, NumberKeyframeTrack, Scene, VectorKeyframeTrack } from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { ExerciseDemo } from '@/components/three/ExerciseDemo'

async function buildFixtureGlb(): Promise<string> {
  const scene = new Scene()
  const cube = new Mesh(new BoxGeometry(0.6, 0.6, 0.6), new MeshStandardMaterial({ color: '#C5F03C' }))
  cube.name = 'fixture_cube'
  scene.add(cube)
  const clip = new AnimationClip('fixture_bob', 2, [
    new VectorKeyframeTrack('fixture_cube.position', [0, 1, 2], [0, 0, 0, 0, 0.8, 0, 0, 0, 0]),
    new NumberKeyframeTrack('fixture_cube.rotation[y]', [0, 2], [0, Math.PI * 2]),
  ])
  const buffer = await new GLTFExporter().parseAsync(scene, { binary: true, animations: [clip] })
  return URL.createObjectURL(new Blob([buffer as ArrayBuffer], { type: 'model/gltf-binary' }))
}

export default function DemoViewerFixture() {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    let u: string | undefined
    void buildFixtureGlb().then((x) => setUrl((u = x)))
    return () => {
      if (u) URL.revokeObjectURL(u)
    }
  }, [])
  if (!url) return <p data-testid="fixture-loading">Gerando modelo de teste…</p>
  return (
    <div className="space-y-8 p-6" data-testid="fixture-ready">
      <section data-testid="ok">
        <h1 className="mb-3 text-lg text-fg">Fixture: clipe existente</h1>
        <ExerciseDemo asset={{ availability: 'available', modelUrl: url, clipName: 'fixture_bob' }} exerciseName="Fixture" />
      </section>
      <section data-testid="missing">
        <h1 className="mb-3 text-lg text-fg">Fixture: clipe inexistente</h1>
        <ExerciseDemo asset={{ availability: 'available', modelUrl: url, clipName: 'agachamento_validado' }} exerciseName="Fixture 2" />
      </section>
      <section data-testid="unavailable">
        <ExerciseDemo asset={{ availability: 'unavailable' }} exerciseName="Fixture 3" />
      </section>
    </div>
  )
}
