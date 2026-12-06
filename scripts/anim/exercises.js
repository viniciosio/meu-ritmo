// Our own exercise animations, posed from the "Como fazer" steps of each exercise (no third-party
// material). Each one: muscles to highlight, camera, static props, moving equipment and a timeline of key
// poses ([pose, hold s, move s]). Draft content until reviewed by a physical-education professional.
import { add, mul, sub } from './rig.js'
import { hang, standFeet, lineBody, onBall, supine, mid } from './poses.js'
import { MORE, MORE_ALIASES } from './exercises-more.js'
import { EXTRA } from './exercises-extra.js'

// ---------- shared poses
const rdlTop = { pelvis: [0, 0.955, 0], spine: [4, 0, 0], ...standFeet(), lHand: hang('l', 0.1), rHand: hang('r', 0.1) }
const rdlBottom = { pelvis: [0, 0.8, -0.33], spine: [66, 0, 0], head: -18, ...standFeet(), lHand: hang('l', 0.02), rHand: hang('r', 0.02) }

const BASE = {
  romanian_deadlift: {
    primary: ['hamstrings', 'glutes'],
    secondary: ['lower_back', 'forearms'],
    camera: { az: 58, el: 10 },
    equipment: (k) => {
      const bar = k.barbell(0.2)
      return (J) => bar(mid(J.lGrip, J.rGrip), sub(J.lGrip, J.rGrip))
    },
    steps: [
      [rdlTop, 0.4, 1.5],
      [rdlBottom, 0.3, 1.3],
    ],
  },

  db_romanian_deadlift: {
    primary: ['hamstrings', 'glutes'],
    secondary: ['lower_back', 'forearms'],
    camera: { az: 58, el: 10 },
    equipment: (k) => {
      const l = k.dumbbell(1)
      const r = k.dumbbell(1)
      return (J) => {
        l(J.lGrip, [1, 0, 0])
        r(J.rGrip, [1, 0, 0])
      }
    },
    steps: [
      [{ ...rdlTop, lHand: hang('l', 0.1, -0.02), rHand: hang('r', 0.1, -0.02) }, 0.4, 1.5],
      [{ ...rdlBottom, lHand: hang('l', 0.03, -0.03), rHand: hang('r', 0.03, -0.03) }, 0.3, 1.3],
    ],
  },

  leg_curl: {
    primary: ['hamstrings'],
    secondary: ['calves'],
    camera: { az: 90, el: 16 },
    props: (k) => {
      k.box([0, 0.5, 0.16], [0.34, 0.1, 1.2], k.M.pad)
      k.box([0, 0.23, 0.16], [0.08, 0.44, 0.9])
      k.box([0, 0.02, 0.16], [0.5, 0.04, 1.1])
      k.box([0, 0.36, 0.66], [0.6, 0.04, 0.04], k.M.metal)
    },
    equipment: (k) => {
      const lever = k.rod(0.018)
      const roller = k.rod(0.045, k.M.pad)
      const pivot = [0.2, 0.52, -0.46]
      return (J) => {
        const a = mid(J.lAnkle, J.rAnkle)
        const d = sub(a, mid(J.lKnee, J.rKnee))
        const l = Math.hypot(...d)
        const back = [0, -d[2] / l, d[1] / l] // perpendicular to the shin, on the calf side
        const c = add(add(a, mul(d, -0.06 / l)), mul(back, 0.075))
        roller.set(add(c, [0.2, 0, 0]), add(c, [-0.2, 0, 0]))
        lever.set(pivot, add(c, [0.2, 0, 0]))
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.665, 0.02], spine: [90, 0, 0], head: -55, lHand: [0.22, 0.42, 0.66], rHand: [-0.22, 0.42, 0.66], lElbow: [0.6, -1, 0], rElbow: [-0.6, -1, 0] }
      const straight = { ...base, lFoot: [0.1, 0.61, -0.86], rFoot: [-0.1, 0.61, -0.86], lToe: [0, -0.5, -1], rToe: [0, -0.5, -1] }
      const curled = { ...base, lFoot: [0.1, 1.0, -0.62], rFoot: [-0.1, 1.0, -0.62], lToe: [0, 1, -0.6], rToe: [0, 1, -0.6] }
      return [
        [straight, 0.3, 1.0],
        [curled, 0.4, 1.4],
      ]
    })(),
  },

  bulgarian_split_squat: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'adductors'],
    camera: { az: 72, el: 10 },
    props: (k) => {
      k.box([-0.06, 0.4, -0.78], [0.34, 0.08, 0.6], k.M.pad)
      k.box([-0.06, 0.18, -0.78], [0.08, 0.36, 0.4])
    },
    steps: (() => {
      const feet = { lFoot: [0.11, 0.08, 0.36], rFoot: [-0.1, 0.5, -0.58], rToe: [0, -0.55, -1] }
      const up = { pelvis: [0, 0.9, -0.02], spine: [6, 0, 0], ...feet, lHand: hang('l', 0.02, 0.04), rHand: hang('r', 0.02, 0.04) }
      const down = { pelvis: [0, 0.6, -0.04], spine: [14, 0, 0], ...feet, lHand: hang('l', 0.02, 0.06), rHand: hang('r', 0.02, 0.06) }
      return [
        [up, 0.4, 1.4],
        [down, 0.3, 1.2],
      ]
    })(),
  },
  calf_raise_machine: {
    primary: ['calves'],
    camera: { az: 60, el: 6 },
    props: (k) => {
      k.box([0, 0.04, 0.12], [0.6, 0.08, 0.2])
      k.box([0.42, 1.05, -0.42], [0.08, 2.1, 0.08])
      k.box([-0.42, 1.05, -0.42], [0.08, 2.1, 0.08])
      k.box([0, 0.01, -0.15], [1.0, 0.02, 0.7])
    },
    equipment: (k) => {
      const pads = [k.rod(0.055, k.M.pad), k.rod(0.055, k.M.pad)]
      const arms = [k.rod(0.016), k.rod(0.016)]
      return (J) => {
        for (const [i, s] of [[0, 'l'], [1, 'r']]) {
          const sh = J[s + 'Shoulder']
          const c = add(sh, [0, 0.075, 0])
          pads[i].set(add(c, [0, 0, -0.1]), add(c, [0, 0, 0.12]))
          arms[i].set(add(c, [0, 0, -0.08]), [i === 0 ? 0.42 : -0.42, c[1], -0.42])
        }
      }
    },
    steps: (() => {
      const pose = (pitch) => {
        const lA = onBall([0.11, 0.085, 0.17], pitch)
        const rA = onBall([-0.11, 0.085, 0.17], pitch)
        return { pelvis: [0, lA[1] + 0.87, lA[2] - 0.02], spine: [2, 0, 0], lFoot: lA, rFoot: rA, lFootPitch: pitch, rFootPitch: pitch, lHand: (T) => add(T.lShoulder, [0.06, 0.1, 0.13]), rHand: (T) => add(T.rShoulder, [-0.06, 0.1, 0.13]), lElbow: [0.5, -1, 0], rElbow: [-0.5, -1, 0] }
      }
      return [
        [pose(-18), 0.3, 1.0],
        [pose(38), 0.7, 1.1],
      ]
    })(),
  },

  lateral_raise_cable: {
    primary: ['shoulders'],
    secondary: ['traps'],
    camera: { az: 22, el: 8 },
    props: (k) => k.box([-0.52, 1.0, 0.05], [0.12, 2.0, 0.14]),
    equipment: (k) => {
      const cable = k.cable([-0.45, 0.14, 0.12])
      const handle = k.rod(0.02)
      return (J) => {
        cable(J.lGrip)
        handle.set(add(J.lGrip, [0, 0, -0.05]), add(J.lGrip, [0, 0, 0.05]))
      }
    },
    steps: (() => {
      const base = { pelvis: [0.04, 0.955, 0], spine: [3, -2, 0], ...standFeet(0.12, 0.02), rHand: [-0.46, 1.08, 0.06], rElbow: [-0.3, -1, -0.4] }
      return [
        [{ ...base, lHand: (T) => add(T.lShoulder, [-0.22, -0.5, 0.15]), lElbow: [0.4, 0, -1] }, 0.25, 1.3],
        [{ ...base, lHand: (T) => add(T.lShoulder, [0.52, -0.03, 0.1]), lElbow: [0, -0.2, -1] }, 0.45, 1.5],
      ]
    })(),
  },

  face_pull: {
    primary: ['rear_delts'],
    secondary: ['upper_back', 'traps'],
    camera: { az: 50, el: 14 },
    props: (k) => k.box([0, 1.05, 1.18], [0.16, 2.1, 0.14]),
    equipment: (k) => {
      const from = [0, 1.62, 1.08]
      const ropes = [k.cable(from), k.cable(from)]
      return (J) => {
        ropes[0](J.lGrip)
        ropes[1](J.rGrip)
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.955, -0.05], spine: [-6, 0, 0], lFoot: [0.12, 0.08, 0.12], rFoot: [-0.12, 0.08, -0.14] }
      return [
        [{ ...base, lHand: (T) => add(T.lShoulder, [-0.1, 0.12, 0.5]), rHand: (T) => add(T.rShoulder, [0.1, 0.12, 0.5]), lElbow: [1, -0.5, 0], rElbow: [-1, -0.5, 0] }, 0.25, 1.2],
        [{ ...base, lHand: (T) => add(T.lShoulder, [0.02, 0.2, 0.06]), rHand: (T) => add(T.rShoulder, [-0.02, 0.2, 0.06]), lElbow: [1, 0.15, -0.3], rElbow: [-1, 0.15, -0.3] }, 0.5, 1.3],
      ]
    })(),
  },

  dead_bug: {
    primary: ['abs'],
    secondary: ['obliques'],
    camera: { az: 70, el: 28 },
    props: (k) => k.box([0, 0.005, 0.25], [0.7, 0.01, 1.9], k.M.pad, false),
    steps: (() => {
      const base = { pelvis: [0, 0.125, 0.2], spine: [-90, 0, 0], head: 8, lKnee: [0, 1, 0.2], rKnee: [0, 1, 0.2] }
      const up = (s) => (T) => add(s === 'l' ? T.lShoulder : T.rShoulder, [0, 0.54, 0.02])
      const over = (s) => (T) => add(s === 'l' ? T.lShoulder : T.rShoulder, [0, 0.08, -0.53])
      const table = (x) => [x, 0.56, 0.68]
      const long = (x) => [x, 0.16, 1.12]
      const rest = { ...base, lHand: up('l'), rHand: up('r'), lFoot: table(0.1), rFoot: table(-0.1), lToe: [0, 1, 0.3], rToe: [0, 1, 0.3] }
      const a = { ...rest, lHand: over('l'), rFoot: long(-0.1), rToe: [0, 0.7, 1] }
      const b = { ...rest, rHand: over('r'), lFoot: long(0.1), lToe: [0, 0.7, 1] }
      return [
        [rest, 0.25, 1.1],
        [a, 0.45, 1.1],
        [rest, 0.25, 1.1],
        [b, 0.45, 1.1],
      ]
    })(),
  },

  bird_dog: {
    primary: ['abs'],
    secondary: ['lower_back', 'glutes'],
    camera: { az: 72, el: 20 },
    props: (k) => k.box([0, 0.005, 0], [0.7, 0.01, 1.9], k.M.pad, false),
    steps: (() => {
      const base = { pelvis: [0, 0.57, -0.02], spine: [88, 0, 0], head: -12, lToe: [0, -0.25, -1], rToe: [0, -0.25, -1] }
      const handOn = (s) => (T) => [(s === 'l' ? 1 : -1) * 0.17, 0.05, (s === 'l' ? T.lShoulder : T.rShoulder)[2] + 0.02]
      const kneeOn = (x) => [x, 0.08, -0.5]
      const reach = (s) => (T) => add(s === 'l' ? T.lShoulder : T.rShoulder, [0, 0.03, 0.54])
      const kick = (s) => (T) => add(s === 'l' ? T.lHip : T.rHip, [0, 0.03, -0.84])
      const rest = { ...base, lHand: handOn('l'), rHand: handOn('r'), lFoot: kneeOn(0.1), rFoot: kneeOn(-0.1) }
      return [
        [rest, 0.2, 1.1],
        [{ ...rest, rHand: reach('r'), lFoot: kick('l'), lToe: [0, -0.4, -1] }, 0.8, 1.1],
        [rest, 0.2, 1.1],
        [{ ...rest, lHand: reach('l'), rFoot: kick('r'), rToe: [0, -0.4, -1] }, 0.8, 1.1],
      ]
    })(),
  },

  hanging_knee_raise: {
    primary: ['abs'],
    secondary: ['forearms', 'obliques'],
    camera: { az: 62, el: 4 },
    props: (k) => {
      k.box([0.62, 1.12, 0], [0.07, 2.24, 0.07])
      k.box([-0.62, 1.12, 0], [0.07, 2.24, 0.07])
      k.rod(0.016).set([-0.66, 2.2, 0], [0.66, 2.2, 0])
      k.track([0, 2.3, 0])
    },
    steps: (() => {
      const hands = { lHand: [0.25, 2.135, 0.0], rHand: [-0.25, 2.135, 0.0], lElbow: [0.2, 0, -1], rElbow: [-0.2, 0, -1] }
      const hangP = { pelvis: [0, 1.15, -0.01], spine: [0, 0, 0], ...hands, lFoot: [0.1, 0.27, 0.0], rFoot: [-0.1, 0.27, 0.0], lFootPitch: 35, rFootPitch: 35 }
      const up = { pelvis: [0, 1.17, -0.04], spine: [-4, 0, 0], pelvisRot: [-18, 0, 0], ...hands, lFoot: [0.1, 0.75, 0.42], rFoot: [-0.1, 0.75, 0.42], lFootPitch: 40, rFootPitch: 40 }
      return [
        [hangP, 0.35, 1.2],
        [up, 0.45, 1.4],
      ]
    })(),
  },

  db_overhead_triceps: {
    primary: ['triceps'],
    camera: { az: 72, el: 8 },
    props: (k) => {
      k.box([0, 0.4, -0.05], [0.36, 0.08, 0.5], k.M.pad)
      k.box([0, 0.18, -0.05], [0.08, 0.36, 0.36])
    },
    equipment: (k) => {
      const db = k.dumbbell(1.15)
      return (J) => {
        const c = mid(J.lGrip, J.rGrip)
        const along = mid(J.lFdir, J.rFdir)
        db(add(c, mul(along, 0.06)), along)
      }
    },
    steps: (() => {
      const seat = { pelvis: [0, 0.555, -0.04], spine: [2, 0, 0], lFoot: [0.15, 0.08, 0.48], rFoot: [-0.15, 0.08, 0.48] }
      const top = { ...seat, lHand: (T) => [0.035, T.lShoulder[1] + 0.53, T.lShoulder[2] + 0.04], rHand: (T) => [-0.035, T.rShoulder[1] + 0.53, T.rShoulder[2] + 0.04], lElbow: [0.3, 0, 1], rElbow: [-0.3, 0, 1] }
      const low = { ...seat, lHand: (T) => [0.035, T.lShoulder[1] + 0.12, T.lShoulder[2] - 0.17], rHand: (T) => [-0.035, T.rShoulder[1] + 0.12, T.rShoulder[2] - 0.17], lElbow: [0.25, 1, 0.55], rElbow: [-0.25, 1, 0.55] }
      return [
        [top, 0.35, 1.4],
        [low, 0.25, 1.2],
      ]
    })(),
  },

  hip_thrust: {
    primary: ['glutes'],
    secondary: ['hamstrings'],
    camera: { az: 78, el: 10 },
    props: (k) => {
      k.box([0, 0.38, -0.6], [1.0, 0.08, 0.38], k.M.pad)
      k.box([0, 0.17, -0.6], [0.9, 0.34, 0.12])
    },
    equipment: (k) => {
      const bar = k.barbell(0.2)
      return (J) => bar(add(J.P, J.Rp([0, -0.02, 0.165])), [1, 0, 0])
    },
    steps: (() => {
      const feet = { lFoot: [0.14, 0.08, 0.5], rFoot: [-0.14, 0.08, 0.5], lToe: [0.15, 0, 1], rToe: [-0.15, 0, 1], lKnee: [0.2, 1, 0.3], rKnee: [-0.2, 1, 0.3] }
      const grip = (s) => (T) => add(T.P, T.Rp([s * 0.3, 0.0, 0.2]))
      const down = { pelvis: [0, 0.27, 0.0], spine: [-58, 0, 0], head: 25, ...feet, lHand: grip(1), rHand: grip(-1), lElbow: [0.4, 0.5, -1], rElbow: [-0.4, 0.5, -1] }
      const up = { pelvis: [0, 0.53, 0.06], spine: [-86, 0, 0], head: 40, ...feet, lHand: grip(1), rHand: grip(-1), lElbow: [0.4, 0.5, -1], rElbow: [-0.4, 0.5, -1] }
      return [
        [down, 0.3, 1.2],
        [up, 0.6, 1.3],
      ]
    })(),
  },

  kettlebell_swing: {
    primary: ['glutes', 'hamstrings'],
    secondary: ['lower_back', 'shoulders', 'abs'],
    camera: { az: 72, el: 8 },
    equipment: (k) => {
      const kb = k.kettlebell()
      return (J) => kb(mid(J.lGrip, J.rGrip), mid(J.lFdir, J.rFdir), [1, 0, 0])
    },
    steps: (() => {
      const feet = standFeet(0.17, 0.03)
      const low = { pelvis: [0, 0.8, -0.24], spine: [58, 0, 0], head: -20, ...feet, lHand: [0.035, 0.6, -0.08], rHand: [-0.035, 0.6, -0.08], lElbow: [0.2, 0, -1], rElbow: [-0.2, 0, -1] }
      const top = { pelvis: [0, 0.955, 0], spine: [-3, 0, 0], ...feet, lHand: (T) => add(T.lShoulder, [-0.145, -0.06, 0.52]), rHand: (T) => add(T.rShoulder, [0.145, -0.06, 0.52]), lElbow: [0.2, -1, 0], rElbow: [-0.2, -1, 0] }
      return [
        [low, 0.05, 0.6],
        [top, 0.2, 0.7],
      ]
    })(),
  },

  db_floor_press: {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders'],
    camera: { az: 58, el: 26 },
    props: (k) => k.box([0, 0.005, 0.15], [0.9, 0.01, 1.9], k.M.pad, false),
    equipment: (k) => {
      const l = k.dumbbell(1)
      const r = k.dumbbell(1)
      return (J) => {
        l(J.lGrip, [0, 0, 1])
        r(J.rGrip, [0, 0, 1])
      }
    },
    steps: (() => {
      const base = { ...supine(0.15), head: 10 }
      const down = { ...base, lHand: (T) => add(T.lShoulder, [0.22, 0.2, 0.12]), rHand: (T) => add(T.rShoulder, [-0.22, 0.2, 0.12]), lElbow: [0.5, -1, 0], rElbow: [-0.5, -1, 0] }
      const up = { ...base, lHand: (T) => add(T.lShoulder, [-0.02, 0.53, 0.03]), rHand: (T) => add(T.rShoulder, [0.02, 0.53, 0.03]), lElbow: [0.5, -1, 0], rElbow: [-0.5, -1, 0] }
      return [
        [down, 0.3, 1.2],
        [up, 0.35, 1.4],
      ]
    })(),
  },

  burpee: {
    primary: ['quads', 'chest'],
    secondary: ['shoulders', 'abs', 'calves'],
    camera: { az: 74, el: 14 },
    steps: (() => {
      const feet = standFeet(0.12, 0)
      const stand = { pelvis: [0, 0.955, 0], spine: [0, 0, 0], ...feet, lHand: hang('l', 0.03, 0.04), rHand: hang('r', 0.03, 0.04) }
      const hands = { lHand: [0.2, 0.05, 0.42], rHand: [-0.2, 0.05, 0.42], lElbow: [0.3, 0, -1], rElbow: [-0.3, 0, -1] }
      const squat = { pelvis: [0, 0.46, -0.1], spine: [42, 0, 0], head: -20, ...feet, ...hands }
      const plank = { ...lineBody(70, -0.86, 0.1, 0.1), ...hands, lToe: [0, -1, 0.25], rToe: [0, -1, 0.25] }
      return [
        [stand, 0.25, 0.6],
        [squat, 0.1, 0.4],
        [plank, 0.35, 0.4],
        [squat, 0.1, 0.6],
      ]
    })(),
  },

  'cal-wall-pushup': {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders'],
    camera: { az: 90, el: 8 },
    props: (k) => k.box([0, 1.0, 1.03], [0.9, 2.0, 0.06]),
    steps: (() => {
      const hands = { lHand: [0.24, 1.3, 0.97], rHand: [-0.24, 1.3, 0.97], lElbow: [0.7, -1, -0.3], rElbow: [-0.7, -1, -0.3] }
      return [
        [{ ...lineBody(22, -0.05, 0.08, 0.11), ...hands }, 0.3, 1.2],
        [{ ...lineBody(30, -0.05, 0.08, 0.11), ...hands, head: -22 }, 0.25, 1.2],
      ]
    })(),
  },

  'cal-diamond-pushup': {
    primary: ['triceps', 'chest'],
    secondary: ['shoulders'],
    camera: { az: 58, el: 18 },
    props: (k) => k.box([0, 0.005, -0.2], [0.7, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const hands = { lHand: [0.06, 0.05, 0.36], rHand: [-0.06, 0.05, 0.36], lElbow: [0.45, 0.3, -1], rElbow: [-0.45, 0.3, -1] }
      const toes = { lToe: [0, -1, 0.2], rToe: [0, -1, 0.2] }
      return [
        [{ ...lineBody(68, -0.9, 0.1, 0.09), ...hands, ...toes, head: -15 }, 0.3, 1.3],
        [{ ...lineBody(79, -0.9, 0.1, 0.09), ...hands, ...toes, head: -15 }, 0.2, 1.1],
      ]
    })(),
  },

  'cal-superman': {
    primary: ['lower_back', 'glutes'],
    secondary: ['upper_back'],
    camera: { az: 90, el: 6 },
    props: (k) => k.box([0, 0.005, 0.05], [0.7, 0.01, 2.3], k.M.pad, false),
    steps: (() => {
      const base = { pelvis: [0, 0.115, 0], pelvisRot: [90, 0, 0], lToe: [0, -0.35, -1], rToe: [0, -0.35, -1], lElbow: [0.2, 1, 0], rElbow: [-0.2, 1, 0] }
      const down = { ...base, spine: [90, 0, 0], head: -5, lHand: (T) => add(T.lShoulder, [0.06, -0.04, 0.54]), rHand: (T) => add(T.rShoulder, [-0.06, -0.04, 0.54]), lFoot: [0.1, 0.07, -0.89], rFoot: [-0.1, 0.07, -0.89] }
      const up = { ...base, spine: [80, 0, 0], head: -12, lHand: (T) => add(T.lShoulder, [0.06, 0.12, 0.52]), rHand: (T) => add(T.rShoulder, [-0.06, 0.12, 0.52]), lFoot: [0.1, 0.24, -0.87], rFoot: [-0.1, 0.24, -0.87] }
      return [
        [down, 0.3, 1.2],
        [up, 0.8, 1.3],
      ]
    })(),
  },

  'cal-calf-raise': {
    primary: ['calves'],
    camera: { az: 76, el: 5 },
    steps: (() => {
      const pose = (pitch) => {
        const lA = onBall([0.11, 0.005, 0.15], pitch)
        const rA = onBall([-0.11, 0.005, 0.15], pitch)
        return { pelvis: [0, lA[1] + 0.875, lA[2] - 0.02], spine: [2, 0, 0], lFoot: lA, rFoot: rA, lFootPitch: pitch, rFootPitch: pitch, lHand: hang('l', 0.02, 0.05), rHand: hang('r', 0.02, 0.05) }
      }
      return [
        [pose(0), 0.3, 1.0],
        [pose(38), 0.6, 1.1],
      ]
    })(),
  },

  'cal-crunch': {
    primary: ['abs'],
    camera: { az: 66, el: 18 },
    props: (k) => k.box([0, 0.005, 0.2], [0.8, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const hands = { lHand: (T) => add(T.neckBase, T.Rs([0.13, 0.14, 0.04])), rHand: (T) => add(T.neckBase, T.Rs([-0.13, 0.14, 0.04])), lElbow: [1, 0.2, 0], rElbow: [-1, 0.2, 0] }
      return [
        [{ ...supine(0.15), ...hands }, 0.3, 1.0],
        [{ ...supine(0.15), spine: [-62, 0, 0], head: 14, ...hands }, 0.5, 1.2],
      ]
    })(),
  },

  'cal-knee-raise': {
    primary: ['abs'],
    secondary: ['obliques'],
    camera: { az: 66, el: 18 },
    props: (k) => k.box([0, 0.005, 0.2], [0.8, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const arms = { lHand: (T) => add(T.lShoulder, [0.08, -0.07, 0.52]), rHand: (T) => add(T.rShoulder, [-0.08, -0.07, 0.52]) }
      const rest = { ...supine(0.15), ...arms }
      const knee = (x) => [x, 0.42, 0.42]
      return [
        [rest, 0.2, 1.0],
        [{ ...rest, lFoot: knee(0.12), lToe: [0, 0.3, 1] }, 0.4, 1.0],
        [rest, 0.2, 1.0],
        [{ ...rest, rFoot: knee(-0.12), rToe: [0, 0.3, 1] }, 0.4, 1.0],
      ]
    })(),
  },

  'cal-side-leg-raise': {
    primary: ['glutes', 'abductors'],
    camera: { az: -62, el: 22 },
    props: (k) => k.box([0, 0.005, 0.3], [0.8, 0.01, 2.2], k.M.pad, false),
    steps: (() => {
      const base = { pelvis: [0, 0.17, 0.2], spine: [-90, 90, 0], head: 0, rFoot: [0, 0.075, 1.09], rToe: [-1, 0, 0.25], lToe: [-1, 0, 0.25], lKnee: [-1, 0, 0], rKnee: [-1, 0, 0], lHand: [-0.3, 0.05, -0.05], lElbow: [0, 1, 0], rHand: (T) => add(T.rShoulder, [0, 0.03, -0.5]) }
      return [
        [{ ...base, lFoot: [0, 0.22, 1.08] }, 0.3, 1.2],
        [{ ...base, lFoot: [0, 0.58, 1.0] }, 0.6, 1.3],
      ]
    })(),
  },
}

/** Same animation for the equivalent exercise of the other tab. */
export const EXERCISES = { ...BASE, ...MORE, ...EXTRA }
export const ALIASES = { 'cal-crunch': ['crunch'], 'cal-superman': ['superman'], 'cal-calf-raise': ['calf_raise'], ...MORE_ALIASES }
