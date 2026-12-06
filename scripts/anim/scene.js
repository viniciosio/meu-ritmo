// Renders one exercise animation (scripts/anim/exercises.js) with Three.js. Used by render.mjs in a
// headless browser: window.setup(id) builds the scene, window.draw(t) renders the frame at t seconds.
import * as THREE from 'three'
import { BODY, add, cross, mul, norm, solve, sub, timeline, len } from './rig.js'
import { EXERCISES } from './exercises.js'

const COLORS = {
  bg: 0x141512, // --fytro-bg-secondary: the clip sits on bg-2 in the app
  floor: 0x1a1b18,
  body: 0x6c7068,
  joint: 0x575b54,
  primary: 0xc5f03c, // --fytro-primary
  secondary: 0x7d9a2a,
  prop: 0x34362f,
  pad: 0x24261f,
  metal: 0xa4a89e,
  plate: 0x26282a,
  cable: 0xd8dbd2,
}

const V = (a) => new THREE.Vector3(a[0], a[1], a[2])
const mat = (color, rough = 0.75, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
const UP = new THREE.Vector3(0, 1, 0)

/** Orients a unit-height mesh (along +y) from a to b. */
function between(mesh, a, b) {
  const d = sub(b, a)
  mesh.position.copy(V(add(a, mul(d, 0.5))))
  mesh.quaternion.setFromUnitVectors(UP, V(norm(d)))
}

/** Orients a mesh with a full basis (x, y, z axes given as arrays). */
function basis(mesh, x, y, z) {
  const m = new THREE.Matrix4().makeBasis(V(x), V(y), V(z))
  mesh.quaternion.setFromRotationMatrix(m)
}

// Muscle overlays: where each muscle sits on the body, in the frame of a segment or of the trunk.
// seg: trunk (pelvis origin, spine frame) | pelvis | l/r thigh, shin, upperArm, forearm. off: [x, along, z].
const OVERLAYS = {
  chest: [['trunk', [0.075, 0.37, 0.095], [0.085, 0.07, 0.04]], ['trunk', [-0.075, 0.37, 0.095], [0.085, 0.07, 0.04]]],
  abs: [['trunk', [0, 0.17, 0.1], [0.075, 0.13, 0.035]]],
  obliques: [['trunk', [0.13, 0.17, 0.04], [0.04, 0.1, 0.06]], ['trunk', [-0.13, 0.17, 0.04], [0.04, 0.1, 0.06]]],
  lats: [['trunk', [0.11, 0.3, -0.07], [0.06, 0.13, 0.05]], ['trunk', [-0.11, 0.3, -0.07], [0.06, 0.13, 0.05]]],
  upper_back: [['trunk', [0.06, 0.37, -0.095], [0.07, 0.08, 0.035]], ['trunk', [-0.06, 0.37, -0.095], [0.07, 0.08, 0.035]]],
  lower_back: [['trunk', [0.04, 0.14, -0.1], [0.04, 0.1, 0.03]], ['trunk', [-0.04, 0.14, -0.1], [0.04, 0.1, 0.03]]],
  traps: [['trunk', [0.07, 0.47, -0.05], [0.075, 0.045, 0.045]], ['trunk', [-0.07, 0.47, -0.05], [0.075, 0.045, 0.045]]],
  glutes: [['pelvis', [0.065, -0.05, -0.095], [0.075, 0.085, 0.055]], ['pelvis', [-0.065, -0.05, -0.095], [0.075, 0.085, 0.055]]],
  shoulders: [['lShoulder', [0, 0, 0], [0.068, 0.068, 0.068]], ['rShoulder', [0, 0, 0], [0.068, 0.068, 0.068]]],
  rear_delts: [['lShoulderBack', [0, 0, 0], [0.055, 0.06, 0.045]], ['rShoulderBack', [0, 0, 0], [0.055, 0.06, 0.045]]],
  quads: [['lThigh', [0, 0.5, 0.045], [0.058, 0.17, 0.042]], ['rThigh', [0, 0.5, 0.045], [0.058, 0.17, 0.042]]],
  hamstrings: [['lThigh', [0, 0.5, -0.045], [0.056, 0.17, 0.04]], ['rThigh', [0, 0.5, -0.045], [0.056, 0.17, 0.04]]],
  adductors: [['lThigh', [-0.04, 0.4, 0], [0.035, 0.15, 0.045]], ['rThigh', [0.04, 0.4, 0], [0.035, 0.15, 0.045]]],
  abductors: [['lThigh', [0.05, 0.25, 0], [0.035, 0.13, 0.05]], ['rThigh', [-0.05, 0.25, 0], [0.035, 0.13, 0.05]]],
  calves: [['lShin', [0, 0.32, -0.03], [0.045, 0.12, 0.038]], ['rShin', [0, 0.32, -0.03], [0.045, 0.12, 0.038]]],
  biceps: [['lUpperArm', [0, 0.5, 0.028], [0.036, 0.11, 0.03]], ['rUpperArm', [0, 0.5, 0.028], [0.036, 0.11, 0.03]]],
  triceps: [['lUpperArm', [0, 0.5, -0.03], [0.038, 0.12, 0.032]], ['rUpperArm', [0, 0.5, -0.03], [0.038, 0.12, 0.032]]],
  forearms: [['lForearm', [0, 0.35, 0], [0.04, 0.1, 0.036]], ['rForearm', [0, 0.35, 0], [0.04, 0.1, 0.036]]],
}

let state = null

export function setup(id, size = 640) {
  const def = EXERCISES[id]
  if (!def) throw new Error('unknown exercise ' + id)
  const tl = timeline(def.steps, { linear: def.linear })

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(2)
  renderer.setSize(size, size)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  document.body.innerHTML = ''
  document.body.style.margin = '0'
  document.body.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(COLORS.bg)
  scene.add(new THREE.HemisphereLight(0xf2f5ea, 0x1a1b17, 1.6))
  const key = new THREE.DirectionalLight(0xffffff, 2.2)
  key.position.set(1.5, 3, 2.5)
  scene.add(key)
  const rim = new THREE.DirectionalLight(0xdfe8c8, 0.9)
  rim.position.set(-2, 2, -2.5)
  scene.add(rim)

  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.4, 64), new THREE.MeshBasicMaterial({ color: COLORS.floor }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  // ---- body
  const M = { body: mat(COLORS.body, 0.6), joint: mat(COLORS.joint, 0.6), primary: mat(COLORS.primary, 0.55), secondary: mat(COLORS.secondary, 0.6) }
  const B = BODY
  const seg = (rTop, rBottom, length) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, length, 20), M.body)
    scene.add(m)
    return m
  }
  const ball = (r, material = M.joint) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material)
    scene.add(m)
    return m
  }
  const parts = {
    trunk: new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.2, 8, 24), M.body),
    pelvis: new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), M.body),
    neck: seg(0.045, 0.05, B.neck),
    head: ball(B.headR, M.body),
  }
  parts.trunk.scale.set(1.22, 1, 0.72)
  parts.pelvis.scale.set(1.12, 0.72, 0.82)
  scene.add(parts.trunk, parts.pelvis)
  for (const s of ['l', 'r']) {
    parts[s + 'UpperArm'] = seg(0.046, 0.04, B.upperArm)
    parts[s + 'Forearm'] = seg(0.04, 0.03, B.forearm)
    parts[s + 'Thigh'] = seg(0.072, 0.054, B.thigh)
    parts[s + 'Shin'] = seg(0.054, 0.04, B.shin)
    parts[s + 'Hand'] = ball(0.04, M.body)
    parts[s + 'Foot'] = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.06, 0.23), M.body)
    scene.add(parts[s + 'Foot'])
    for (const j of ['ShoulderJ', 'ElbowJ', 'HipJ', 'KneeJ', 'AnkleJ']) parts[s + j] = ball(j === 'HipJ' ? 0.07 : j === 'ShoulderJ' ? 0.058 : j === 'KneeJ' ? 0.054 : 0.042)
  }

  const overlays = []
  for (const [muscle, list] of Object.entries(OVERLAYS)) {
    const level = def.primary.includes(muscle) ? 'primary' : (def.secondary ?? []).includes(muscle) ? 'secondary' : null
    if (!level) continue
    for (const [segName, off, scale] of list) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), M[level])
      m.scale.set(...scale)
      scene.add(m)
      overlays.push({ m, segName, off })
    }
  }

  // ---- props and equipment (built by the exercise definition)
  const kit = makeKit(scene)
  def.props?.(kit)
  const dynamic = def.equipment ? def.equipment(kit) : () => {}

  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50)
  state = { def, tl, renderer, scene, camera, parts, overlays, dynamic, kit }
  fitCamera()
  return { duration: tl.duration, fps: def.fps ?? 25 }
}

function segFrame(a, b, front) {
  const y = norm(sub(b, a))
  let z = sub(front, mul(y, front[0] * y[0] + front[1] * y[1] + front[2] * y[2]))
  z = len(z) < 1e-5 ? [0, 0, 1] : norm(z)
  const x = cross(y, z)
  return { o: a, x, y, z, len: len(sub(b, a)) }
}

function place(pose) {
  const { parts, overlays, dynamic } = state
  const J = solve(pose)
  const { Rs, Rp } = J
  parts.trunk.position.copy(V(add(J.P, Rs([0, 0.27, 0]))))
  basis(parts.trunk, Rs([1, 0, 0]), Rs([0, 1, 0]), Rs([0, 0, 1]))
  parts.pelvis.position.copy(V(add(J.P, Rp([0, -0.03, -0.005]))))
  basis(parts.pelvis, Rp([1, 0, 0]), Rp([0, 1, 0]), Rp([0, 0, 1]))
  between(parts.neck, J.neckBase, add(J.neckBase, J.Rh([0, BODY.neck, 0])))
  parts.head.position.copy(V(J.head))

  const F = {}
  for (const s of ['l', 'r']) {
    between(parts[s + 'UpperArm'], J[s + 'Shoulder'], J[s + 'Elbow'])
    between(parts[s + 'Forearm'], J[s + 'Elbow'], J[s + 'Wrist'])
    between(parts[s + 'Thigh'], J[s + 'Hip'], J[s + 'Knee'])
    between(parts[s + 'Shin'], J[s + 'Knee'], J[s + 'Ankle'])
    parts[s + 'Hand'].position.copy(V(add(J[s + 'Wrist'], mul(J[s + 'Fdir'], 0.045))))
    parts[s + 'ShoulderJ'].position.copy(V(J[s + 'Shoulder']))
    parts[s + 'ElbowJ'].position.copy(V(J[s + 'Elbow']))
    parts[s + 'HipJ'].position.copy(V(J[s + 'Hip']))
    parts[s + 'KneeJ'].position.copy(V(J[s + 'Knee']))
    parts[s + 'AnkleJ'].position.copy(V(J[s + 'Ankle']))
    // foot: heel just behind the ankle, toes forward along toeDir
    const fz = J[s + 'ToeDir']
    const side = Rp([1, 0, 0])
    let fy = norm(cross(fz, side))
    if (fy[1] < 0 && Math.abs(fz[1]) < 0.9) fy = mul(fy, -1)
    const fx = cross(fy, fz)
    const foot = parts[s + 'Foot']
    foot.position.copy(V(add(add(J[s + 'Ankle'], mul(fz, 0.055)), mul(fy, -0.045))))
    basis(foot, fx, fy, fz)
    // segment frames for the muscle overlays ("front" = where the knee/elbow points away from)
    const kneeFront = norm(sub(add(J[s + 'Hip'], J[s + 'Ankle']).map((v) => v / 2), J[s + 'Knee']))
    F[s + 'Thigh'] = segFrame(J[s + 'Hip'], J[s + 'Knee'], mul(kneeFront, -1))
    F[s + 'Shin'] = segFrame(J[s + 'Knee'], J[s + 'Ankle'], mul(kneeFront, -1))
    const elbowBack = norm(sub(J[s + 'Elbow'], add(J[s + 'Shoulder'], J[s + 'Wrist']).map((v) => v / 2)))
    const straightArm = len(sub(J[s + 'Elbow'], add(J[s + 'Shoulder'], J[s + 'Wrist']).map((v) => v / 2))) < 0.02
    const armFront = straightArm ? Rs([0, 0, 1]) : mul(elbowBack, -1)
    F[s + 'UpperArm'] = segFrame(J[s + 'Shoulder'], J[s + 'Elbow'], armFront)
    F[s + 'Forearm'] = segFrame(J[s + 'Elbow'], J[s + 'Wrist'], armFront)
  }

  for (const { m, segName, off } of overlays) {
    let p
    let q = null
    if (segName === 'trunk') {
      p = add(J.P, Rs(off))
      q = [Rs([1, 0, 0]), Rs([0, 1, 0]), Rs([0, 0, 1])]
    } else if (segName === 'pelvis') {
      p = add(J.P, Rp(off))
      q = [Rp([1, 0, 0]), Rp([0, 1, 0]), Rp([0, 0, 1])]
    } else if (segName.endsWith('ShoulderBack')) {
      const s = segName[0]
      p = add(J[s + 'Shoulder'], Rs([s === 'l' ? 0.015 : -0.015, 0, -0.05]))
      q = [Rs([1, 0, 0]), Rs([0, 1, 0]), Rs([0, 0, 1])]
    } else if (segName.endsWith('Shoulder')) {
      p = J[segName]
    } else {
      const f = F[segName]
      p = add(add(add(f.o, mul(f.y, f.len * off[1])), mul(f.x, off[0])), mul(f.z, off[2]))
      q = [f.x, f.y, f.z]
    }
    m.position.copy(V(p))
    if (q) basis(m, ...q)
  }
  dynamic(J)
  return J
}

const POINTS = ['P', 'neckBase', 'head', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lGrip', 'rGrip', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lAnkle', 'rAnkle']

function fitCamera() {
  const { def, tl, camera } = state
  const pts = []
  for (let i = 0; i < 24; i++) {
    const J = solve(tl.at((i / 24) * tl.duration))
    for (const k of POINTS) pts.push(J[k])
    pts.push(add(J.head, [0, BODY.headR + 0.03, 0]))
  }
  for (const p of state.kit.bounds) pts.push(p)
  const box = new THREE.Box3().setFromPoints(pts.map(V))
  const center = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  const radius = Math.max(size.length() / 2, 0.55) * (def.camera?.zoom ?? 1) + 0.08
  const az = ((def.camera?.az ?? 60) * Math.PI) / 180
  const el = ((def.camera?.el ?? 12) * Math.PI) / 180
  const dist = (radius / Math.sin((camera.fov * Math.PI) / 360)) * 0.92
  if (def.camera?.target) center.set(...def.camera.target)
  camera.position.set(center.x + dist * Math.sin(az) * Math.cos(el), center.y + dist * Math.sin(el), center.z + dist * Math.cos(az) * Math.cos(el))
  camera.lookAt(center)
}

export function draw(t) {
  place(state.tl.at(t))
  state.renderer.render(state.scene, state.camera)
}

/** Building blocks for props (static) and equipment (moves with the body every frame). */
function makeKit(scene) {
  const bounds = []
  const M = { prop: mat(COLORS.prop, 0.8), pad: mat(COLORS.pad, 0.9), metal: mat(COLORS.metal, 0.35, 0.7), plate: mat(COLORS.plate, 0.6, 0.2), cable: mat(COLORS.cable, 0.5), bottle: mat(0x8fb4c4, 0.3) }
  const track = (...pts) => bounds.push(...pts)
  const box = (center, size, material = M.prop, track3 = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
    m.position.set(...center)
    scene.add(m)
    if (track3) track(sub(center, mul(size, 0.5)), add(center, mul(size, 0.5)))
    return m
  }
  const rod = (r, material = M.metal) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16), material)
    scene.add(m)
    return {
      m,
      set(a, b) {
        between(m, a, b)
        m.scale.set(1, len(sub(b, a)), 1)
      },
    }
  }
  const disc = (r, w, material = M.plate) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 32), material)
    scene.add(m)
    return {
      m,
      set(center, axis) {
        m.position.copy(V(center))
        m.quaternion.setFromUnitVectors(UP, V(norm(axis)))
      },
    }
  }
  /** Flat board of width `w` (x) and thickness `t`, spanning from a to b (static: pass `fixed`). */
  const slab = (w, t, material = M.prop) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, t), material)
    scene.add(m)
    return {
      m,
      set(a, b, fixed = false) {
        between(m, a, b)
        m.scale.set(1, len(sub(b, a)), 1)
        if (fixed) track(a, b)
      },
    }
  }
  return {
    M,
    bounds,
    box,
    rod,
    disc,
    slab,
    /** Olympic bar centered at `c` along `axis`; plates radius `plateR`. */
    barbell(plateR = 0.2) {
      const bar = rod(0.014)
      const plates = [disc(plateR, 0.06), disc(plateR, 0.06), disc(0.05, 0.03, M.metal), disc(0.05, 0.03, M.metal)]
      return (c, axis = [1, 0, 0]) => {
        const a = norm(axis)
        bar.set(add(c, mul(a, -0.85)), add(c, mul(a, 0.85)))
        plates[0].set(add(c, mul(a, 0.62)), a)
        plates[1].set(add(c, mul(a, -0.62)), a)
        plates[2].set(add(c, mul(a, 0.57)), a)
        plates[3].set(add(c, mul(a, -0.57)), a)
      }
    },
    dumbbell(size = 1) {
      const handle = rod(0.014)
      const heads = [disc(0.055 * size, 0.07 * size, M.plate), disc(0.055 * size, 0.07 * size, M.plate)]
      return (c, axis = [1, 0, 0]) => {
        const a = norm(axis)
        handle.set(add(c, mul(a, -0.1 * size)), add(c, mul(a, 0.1 * size)))
        heads[0].set(add(c, mul(a, 0.085 * size)), a)
        heads[1].set(add(c, mul(a, -0.085 * size)), a)
      }
    },
    kettlebell() {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), M.plate)
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 24, Math.PI), M.plate)
      scene.add(bell, handle)
      return (grip, down = [0, -1, 0], side = [1, 0, 0]) => {
        const d = norm(down)
        handle.position.copy(V(add(grip, mul(d, 0.01))))
        const s = norm(side)
        basis(handle, s, mul(d, -1), cross(s, mul(d, -1)))
        bell.position.copy(V(add(grip, mul(d, 0.14))))
      }
    },
    /** Cable from a fixed pulley point to the hand. */
    cable(from) {
      const c = rod(0.005, M.cable)
      const pulley = disc(0.05, 0.025, M.metal)
      pulley.set(from, [1, 0, 0])
      track(from)
      return (to) => c.set(from, to)
    },
    track,
  }
}

window.setup = setup
window.draw = draw
