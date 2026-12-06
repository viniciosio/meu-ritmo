// Pose helpers shared by the exercise definitions (exercises.js, exercises-more.js).
// Conventions (see rig.js): meters, floor y = 0, the figure faces +z, its left side is +x.
import { BODY, add, mul, sub } from './rig.js'

const D = Math.PI / 180
export const ARM = BODY.upperArm + BODY.forearm
export const mid = (a, b) => mul(add(a, b), 0.5)
const S = (side) => (side === 'l' ? 1 : -1)
const shoulder = (T, side) => (side === 'l' ? T.lShoulder : T.rShoulder)

/** Wrist hanging below the shoulder (arms straight), `dz` forward and `dx` outward. */
export const hang = (side, dz = 0.06, dx = 0.02) => (T) => add(shoulder(T, side), [S(side) * dx, -Math.sqrt((ARM - 0.012) ** 2 - dz * dz - dx * dx), dz])

/** Wrist at an offset from its shoulder in world axes; x is mirrored (positive = outward). */
export const fromShoulder = (side, [x, y, z]) => (T) => add(shoulder(T, side), [S(side) * x, y, z])

/** Point in the trunk frame (origin pelvis; x outward for `side`, y along the spine, z toward the chest). */
export const onTrunk = (side, [x, y, z]) => (T) => add(T.P, T.Rs([S(side) * x, y, z]))

/** Both hands: `fn(side, v)` with the same offset mirrored. */
export const hands = (fn, v) => ({ lHand: fn('l', v), rHand: fn('r', v) })
/** Both elbow (or knee) poles mirrored in x. */
export const elbows = ([x, y, z]) => ({ lElbow: [x, y, z], rElbow: [-x, y, z] })
export const knees = ([x, y, z]) => ({ lKnee: [x, y, z], rKnee: [-x, y, z] })
export const toes = ([x, y, z]) => ({ lToe: [x, y, z], rToe: [-x, y, z] })

export const standFeet = (w = 0.11, z = 0.03) => ({ lFoot: [w, 0.08, z], rFoot: [-w, 0.08, z] })
export const STAND = { pelvis: [0, 0.955, 0], spine: [0, 0, 0], ...standFeet() }

/** Straight body line from the ankles (plank, push-ups): body tilted `theta` from vertical. */
export function lineBody(theta, ankleZ, ankleY = 0.1, w = 0.1) {
  const dir = [0, Math.cos(theta * D), Math.sin(theta * D)]
  return { pelvis: add([0, ankleY, ankleZ], mul(dir, 0.89)), spine: [theta, 0, 0], lFoot: [w, ankleY, ankleZ], rFoot: [-w, ankleY, ankleZ] }
}

/** Ankle position that keeps the ball of the foot on `ball` with the foot tilted `pitch` (toes down > 0). */
export function onBall(ball, pitch) {
  const p = pitch * D
  return sub(ball, [0, -0.12 * Math.sin(p) - 0.075 * Math.cos(p), 0.12 * Math.cos(p) - 0.075 * Math.sin(p)])
}

/** Lying on the back, knees bent and feet flat (crunch, floor press…). */
export const supine = (pz = 0.15) => ({ pelvis: [0, 0.125, pz], spine: [-88, 0, 0], pelvisRot: [-90, 0, 0], lFoot: [0.14, 0.08, pz + 0.62], rFoot: [-0.14, 0.08, pz + 0.62], lToe: [0, 0, 1], rToe: [0, 0, 1] })

/** Static flat bench (pad on top, two legs), along z from z0 to z1. */
export function flatBench(k, z0, z1, top = 0.45, x = 0) {
  const zc = (z0 + z1) / 2
  k.box([x, top - 0.04, zc], [0.3, 0.08, z1 - z0], k.M.pad)
  k.box([x, (top - 0.08) / 2, z0 + 0.12], [0.26, top - 0.08, 0.06])
  k.box([x, (top - 0.08) / 2, z1 - 0.12], [0.26, top - 0.08, 0.06])
}

/** Seat (flat pad) plus a backrest leaning back `deg` from vertical, its bottom at `base`. */
export function seatWithBack(k, seatZ, deg, base, length = 0.75, seatTop = 0.47) {
  flatBench(k, seatZ - 0.22, seatZ + 0.22, seatTop)
  const a = deg * D
  const bot = add(base, [0, 0, -0.06])
  k.slab(0.3, 0.08, k.M.pad).set(bot, add(bot, [0, Math.cos(a) * length, -Math.sin(a) * length]), true)
  k.box([0, base[1] / 2, base[2] - 0.12], [0.08, base[1], 0.08])
}

/** Standing gait in place: 4 keys (left contact, passing, right contact, passing). */
export function gait({ stride = 0.22, lift = 0.16, pelvisY = 0.93, bob = 0.02, spine = 3, arm = 0.18, armBend = false, extra = {} } = {}) {
  const swingArm = (side, fwd) => (armBend ? fromShoulder(side, [0.03, -0.3, fwd]) : hang(side, fwd, 0.04))
  const contact = (lead) => {
    const l = lead === 'l'
    return {
      pelvis: [0, pelvisY - bob, 0],
      spine: [spine, 0, 0],
      lFoot: l ? [0.1, 0.09, stride] : [0.1, 0.11, -stride],
      rFoot: l ? [-0.1, 0.11, -stride] : [-0.1, 0.09, stride],
      lFootPitch: l ? -10 : 25,
      rFootPitch: l ? 25 : -10,
      lHand: swingArm('l', l ? -arm : arm),
      rHand: swingArm('r', l ? arm : -arm),
      ...extra,
    }
  }
  const passing = (swing) => {
    const l = swing === 'l'
    return {
      pelvis: [0, pelvisY + bob, 0],
      spine: [spine, 0, 0],
      lFoot: l ? [0.1, 0.08 + lift, 0.02] : [0.1, 0.08, 0],
      rFoot: l ? [-0.1, 0.08, 0] : [-0.1, 0.08 + lift, 0.02],
      lFootPitch: l ? 10 : 0,
      rFootPitch: l ? 0 : 10,
      lHand: swingArm('l', 0.03),
      rHand: swingArm('r', 0.03),
      ...extra,
    }
  }
  return [contact('l'), passing('r'), contact('r'), passing('l')]
}
