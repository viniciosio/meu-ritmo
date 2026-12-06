// Articulated mannequin for our own exercise animations (no third-party frames, models or poses).
// Pure math, no Three.js: a pose (pelvis position, trunk angles, hand and foot targets) becomes joint
// positions. Arms and legs are solved with two-bone IK, so feet stay planted and hands follow the bar.
// Units: meters. y up, floor at y = 0, the figure faces +z, its left side is +x.

const D = Math.PI / 180

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a) => Math.hypot(a[0], a[1], a[2])
export const norm = (a) => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const lerp = (a, b, t) => a + (b - a) * t

export const BODY = {
  hipHalf: 0.09,
  hipDrop: 0.05,
  thigh: 0.43,
  shin: 0.42,
  spine: 0.5,
  shoulderHalf: 0.18,
  shoulderDrop: 0.05,
  upperArm: 0.29,
  forearm: 0.26,
  neck: 0.1,
  headR: 0.105,
  grip: 0.065,
}

/** Rotation [pitch, roll, yaw] in degrees. pitch > 0 tips the top forward (+z); applied X, then Z, then Y. */
export function frame([pitch = 0, roll = 0, yaw = 0] = []) {
  const [cx, sx, cz, sz, cy, sy] = [Math.cos(pitch * D), Math.sin(pitch * D), Math.cos(roll * D), Math.sin(roll * D), Math.cos(yaw * D), Math.sin(yaw * D)]
  return ([x, y, z]) => {
    ;[y, z] = [y * cx - z * sx, y * sx + z * cx]
    ;[x, y] = [x * cz - y * sz, x * sz + y * cz]
    ;[x, z] = [x * cy + z * sy, -x * sy + z * cy]
    return [x, y, z]
  }
}

/** Two-bone IK: root → mid → end reaching `target`, bending toward `pole`. Out of reach: straight toward it. */
export function ik(root, target, l1, l2, pole) {
  const toT = sub(target, root)
  const dist = Math.min(Math.max(len(toT), Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-4)
  const dir = norm(toT)
  const a = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
  const h = l1 * Math.sqrt(Math.max(0, 1 - a * a))
  let bend = sub(pole, mul(dir, dot(pole, dir)))
  if (len(bend) < 1e-6) bend = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]
  bend = norm(bend)
  const mid = add(add(root, mul(dir, l1 * a)), mul(bend, h))
  return { mid, end: add(root, mul(dir, dist)) }
}

/**
 * Pose fields (all numeric after `resolve`):
 *  pelvis [x,y,z]; spine [pitch,roll,yaw]; pelvisRot (defaults to spine); head (pitch, relative to spine)
 *  lHand/rHand: wrist targets; lElbow/rElbow: elbow pole directions (optional)
 *  lFoot/rFoot: ankle targets; lKnee/rKnee: knee pole directions (optional)
 *  lToe/rToe: foot direction (optional, default: forward, tilted by lFootPitch/rFootPitch in degrees)
 */
export function torso(p) {
  const B = BODY
  const Rs = frame(p.spine)
  const Rp = frame(p.pelvisRot ?? p.spine)
  const P = p.pelvis
  const neckBase = add(P, Rs([0, B.spine, 0]))
  return {
    P,
    Rs,
    Rp,
    neckBase,
    lShoulder: add(neckBase, Rs([B.shoulderHalf, -B.shoulderDrop, 0])),
    rShoulder: add(neckBase, Rs([-B.shoulderHalf, -B.shoulderDrop, 0])),
    lHip: add(P, Rp([B.hipHalf, -B.hipDrop, 0])),
    rHip: add(P, Rp([-B.hipHalf, -B.hipDrop, 0])),
  }
}

export function solve(p) {
  const B = BODY
  const T = torso(p)
  const { Rs, Rp } = T
  const Rh = frame([(p.spine[0] ?? 0) + (p.head ?? 0), p.spine[1] ?? 0, p.spine[2] ?? 0])
  const head = add(T.neckBase, Rh([0, B.neck + B.headR * 0.9, 0.015]))
  const arm = (s, sh, hand, pole) => {
    const r = ik(sh, hand, B.upperArm, B.forearm, pole ?? Rs([s * 0.35, -0.25, -1]))
    const fdir = norm(sub(r.end, r.mid))
    return { elbow: r.mid, wrist: r.end, grip: add(r.end, mul(fdir, B.grip)), fdir }
  }
  const leg = (hip, ankle, pole, toeDir, pitch) => {
    const r = ik(hip, ankle, B.thigh, B.shin, pole ?? Rp([0, 0, 1]))
    const fwd = toeDir ? norm(toeDir) : norm([0, -Math.sin((pitch ?? 0) * D), Math.cos((pitch ?? 0) * D)])
    return { knee: r.mid, ankle: r.end, toeDir: fwd }
  }
  const L = arm(1, T.lShoulder, p.lHand, p.lElbow)
  const R = arm(-1, T.rShoulder, p.rHand, p.rElbow)
  const LL = leg(T.lHip, p.lFoot, p.lKnee, p.lToe, p.lFootPitch)
  const RL = leg(T.rHip, p.rFoot, p.rKnee, p.rToe, p.rFootPitch)
  return {
    ...T,
    Rh,
    head,
    lElbow: L.elbow, lWrist: L.wrist, lGrip: L.grip, lFdir: L.fdir,
    rElbow: R.elbow, rWrist: R.wrist, rGrip: R.grip, rFdir: R.fdir,
    lKnee: LL.knee, lAnkle: LL.ankle, lToeDir: LL.toeDir,
    rKnee: RL.knee, rAnkle: RL.ankle, rToeDir: RL.toeDir,
  }
}

/** Pose fields may be functions of the trunk (shoulders, hips…) — e.g. hands hanging below the shoulders. */
export function resolve(pose) {
  const T = torso(pose)
  const out = {}
  for (const [k, val] of Object.entries(pose)) out[k] = typeof val === 'function' ? val(T) : val
  return out
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function mix(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t)
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => mix(x, b[i] ?? x, t))
  return t < 0.5 ? a : b
}

/**
 * Timeline: [[pose, hold, move], ...] — hold `hold` s on the pose, then `move` s to the next one
 * (the last one moves back to the first, so the clip loops seamlessly). `linear` for cyclic motion (pedalling, running).
 */
export function timeline(steps, { linear = false } = {}) {
  const keys = steps.map(([pose, hold = 0, move = 1]) => ({ pose: resolve(pose), hold, move }))
  const duration = keys.reduce((s, k) => s + k.hold + k.move, 0)
  const at = (time) => {
    let t = ((time % duration) + duration) % duration
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i]
      if (t < k.hold) return k.pose
      t -= k.hold
      if (t < k.move) {
        const next = keys[(i + 1) % keys.length].pose
        const all = new Set([...Object.keys(k.pose), ...Object.keys(next)])
        const e = linear ? t / k.move : ease(t / k.move)
        const out = {}
        for (const f of all) out[f] = k.pose[f] === undefined ? next[f] : next[f] === undefined ? k.pose[f] : mix(k.pose[f], next[f], e)
        return out
      }
      t -= k.move
    }
    return keys[0].pose
  }
  return { duration, at }
}
