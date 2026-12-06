// Second batch of our own animations: the exercises that had only a still photo. Same rules as
// exercises.js — posed from each exercise's "Como fazer" steps, no third-party frames, models or poses.
import { add, cross, mul, norm, sub } from './rig.js'
import { STAND, elbows, flatBench, fromShoulder, gait, hands, hang, knees, lineBody, mid, onTrunk, seatWithBack, standFeet, supine, toes } from './poses.js'

const D = Math.PI / 180
const both = (fn, v) => hands(fn, v)
const mat = (k) => k.box([0, 0.005, -0.1], [0.75, 0.01, 2.0], k.M.pad, false)
const pairOfDumbbells = (axisFn = () => [1, 0, 0], size = 1) => (k) => {
  const l = k.dumbbell(size)
  const r = k.dumbbell(size)
  return (J) => {
    l(J.lGrip, axisFn(J, 'l'))
    r(J.rGrip, axisFn(J, 'r'))
  }
}
const barInHands = (plateR = 0.2) => (k) => {
  const bar = k.barbell(plateR)
  return (J) => bar(mid(J.lGrip, J.rGrip), sub(J.lGrip, J.rGrip))
}
/** Handle along the forearm-perpendicular, upright when the forearm is horizontal (hammer grip, bottle). */
const neutralAxis = (J, s) => norm(cross([1, 0, 0], J[s + 'Fdir']))

// ---------- squats
const squatUp = { ...STAND, ...standFeet(0.15, 0.02), ...toes([0.25, 0, 1]), ...knees([0.3, 0, 1]), lHand: hang('l', 0.04, 0.04), rHand: hang('r', 0.04, 0.04) }
const squatDown = { ...squatUp, pelvis: [0, 0.55, -0.2], spine: [35, 0, 0], head: -20, ...both(fromShoulder, [0.02, -0.03, 0.5]), ...elbows([0.3, -1, 0]) }

const curlUp = (extra = {}) => ({ ...STAND, ...standFeet(0.12, 0.02), ...both(fromShoulder, [0.03, -0.07, 0.14]), ...elbows([0.1, -1, -0.6]), ...extra })
const curlDown = (extra = {}) => ({ ...STAND, ...standFeet(0.12, 0.02), lHand: hang('l', 0.05, 0.04), rHand: hang('r', 0.05, 0.04), ...elbows([0.1, -0.5, -1]), ...extra })

// ---------- lunges (step back, alternating)
const lungeSide = (lead) => {
  const s = lead === 'l' ? 1 : -1
  const front = [s * 0.11, 0.08, 0.12]
  const back = [-s * 0.11, 0.12, -0.62]
  return {
    pelvis: [0, 0.56, -0.2],
    spine: [4, 0, 0],
    lFoot: lead === 'l' ? front : back,
    rFoot: lead === 'l' ? back : front,
    lFootPitch: lead === 'l' ? 0 : 50,
    rFootPitch: lead === 'l' ? 50 : 0,
    lKnee: lead === 'l' ? [0, 0, 1] : [0, -1, 0.3],
    rKnee: lead === 'l' ? [0, -1, 0.3] : [0, 0, 1],
    lHand: hang('l', 0.03, 0.05),
    rHand: hang('r', 0.03, 0.05),
  }
}
const lungeSteps = [
  [{ ...STAND, lHand: hang('l', 0.03, 0.05), rHand: hang('r', 0.03, 0.05) }, 0.25, 1.0],
  [lungeSide('l'), 0.3, 1.0],
  [{ ...STAND, lHand: hang('l', 0.03, 0.05), rHand: hang('r', 0.03, 0.05) }, 0.25, 1.0],
  [lungeSide('r'), 0.3, 1.0],
]

// ---------- floor positions
const pushTop = { ...lineBody(68, -0.95, 0.1, 0.1), ...toes([0, -1, 0.2]), head: -15, lHand: [0.25, 0.05, 0.37], rHand: [-0.25, 0.05, 0.37], ...elbows([1, 0.2, -0.5]) }
const plankPose = (theta) => ({ ...lineBody(theta, -0.95, 0.1, 0.1), ...toes([0, -1, 0.2]), head: -10, lHand: [0.13, 0.05, 0.63], rHand: [-0.13, 0.05, 0.63], ...elbows([0, -1, -0.2]) })
const quadruped = {
  pelvis: [0, 0.57, -0.02],
  spine: [88, 0, 0],
  head: -12,
  ...toes([0, -0.25, -1]),
  lHand: (T) => [0.17, 0.05, T.lShoulder[2] + 0.02],
  rHand: (T) => [-0.17, 0.05, T.rShoulder[2] + 0.02],
  lFoot: [0.1, 0.08, -0.5],
  rFoot: [-0.1, 0.08, -0.5],
}

/** Side plank on the right forearm: body line lifted `deg` from the floor, head toward -z, chest toward -x. */
const sidePlank = (deg) => {
  const a = deg * D
  const dir = [0, Math.sin(a), -Math.cos(a)]
  return {
    pelvis: add([0, 0.17, 1.0], mul(dir, 0.89)),
    spine: [-90 + deg, 90, 0],
    lFoot: [0, 0.255, 1.0],
    rFoot: [0, 0.085, 1.0],
    lToe: [-1, 0, 0.1],
    rToe: [-1, 0, 0.1],
    lKnee: [-1, 0, 0],
    rKnee: [-1, 0, 0],
    rHand: (T) => [T.rShoulder[0] - 0.26, 0.05, T.rShoulder[2] + 0.03],
    rElbow: [0, -1, 0],
    lHand: (T) => add(T.lHip, [-0.06, 0.1, -0.05]),
    lElbow: [0, 1, -0.3],
  }
}

export const MORE = {
  bodyweight_squat: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'abs'],
    camera: { az: 62, el: 10 },
    steps: [
      [squatUp, 0.3, 1.2],
      [squatDown, 0.25, 1.2],
    ],
  },

  'cal-pause-squat': {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'abs'],
    camera: { az: 62, el: 10 },
    steps: [
      [squatUp, 0.3, 1.3],
      [squatDown, 1.6, 1.2],
    ],
  },

  sumo_squat: {
    primary: ['quads', 'adductors', 'glutes'],
    secondary: ['hamstrings'],
    camera: { az: 28, el: 10 },
    steps: (() => {
      const base = { ...standFeet(0.3, 0.02), ...toes([0.6, 0, 1]), ...knees([1, 0, 0.8]), ...both(onTrunk, [0.04, 0.33, 0.2]), ...elbows([1, -1, 0]) }
      return [
        [{ ...base, pelvis: [0, 0.91, 0], spine: [2, 0, 0] }, 0.3, 1.2],
        [{ ...base, pelvis: [0, 0.6, -0.05], spine: [10, 0, 0] }, 0.25, 1.2],
      ]
    })(),
  },

  goblet_squat: {
    primary: ['quads', 'glutes'],
    secondary: ['abs', 'adductors'],
    camera: { az: 40, el: 10 },
    equipment: (k) => {
      const db = k.dumbbell(1.15)
      return (J) => db(add(mid(J.lGrip, J.rGrip), J.Rs([0, -0.03, 0])), J.Rs([0, 1, 0]))
    },
    steps: (() => {
      const base = { ...standFeet(0.15, 0.02), ...toes([0.25, 0, 1]), ...knees([0.3, 0, 1]), ...both(onTrunk, [0.05, 0.3, 0.22]), ...elbows([0.4, -1, 0.3]) }
      return [
        [{ ...base, pelvis: [0, 0.955, 0], spine: [2, 0, 0] }, 0.3, 1.2],
        [{ ...base, pelvis: [0, 0.55, -0.15], spine: [22, 0, 0], head: -10 }, 0.25, 1.2],
      ]
    })(),
  },

  barbell_back_squat: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'lower_back', 'abs'],
    camera: { az: 62, el: 10 },
    equipment: (k) => {
      const bar = k.barbell(0.2)
      return (J) => bar(add(J.neckBase, J.Rs([0, -0.03, -0.11])), J.Rs([1, 0, 0]))
    },
    steps: (() => {
      const base = { ...standFeet(0.15, 0.02), ...toes([0.25, 0, 1]), ...knees([0.3, 0, 1]), ...both(onTrunk, [0.42, 0.46, -0.1]), ...elbows([0.3, -1, -0.6]) }
      return [
        [{ ...base, pelvis: [0, 0.955, 0], spine: [4, 0, 0] }, 0.3, 1.4],
        [{ ...base, pelvis: [0, 0.58, -0.25], spine: [42, 0, 0], head: -25 }, 0.25, 1.3],
      ]
    })(),
  },

  leg_press: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings'],
    camera: { az: 80, el: 12 },
    props: (k) => {
      k.slab(0.42, 0.08, k.M.pad).set([0, 0.28, -0.16], [0, 0.28, 0.24], true)
      k.slab(0.42, 0.08, k.M.pad).set([0, 0.32, -0.1], [0, 0.79, -0.62], true)
      k.box([0, 0.12, 0.2], [0.5, 0.24, 1.2])
      for (const x of [0.4, -0.4]) k.rod(0.025).set([x, 0.45, 0.2], [x, 1.25, 1.0])
      k.track([0, 1.3, 1.05])
    },
    equipment: (k) => {
      const plate = k.slab(0.7, 0.05, k.M.prop)
      const u = [0, Math.SQRT1_2, -Math.SQRT1_2]
      const d = [0, Math.SQRT1_2, Math.SQRT1_2]
      return (J) => {
        const c = add(mid(J.lAnkle, J.rAnkle), mul(d, 0.075))
        plate.set(add(c, mul(u, -0.3)), add(c, mul(u, 0.34)))
      }
    },
    steps: (() => {
      const d = [0, Math.SQRT1_2, Math.SQRT1_2]
      const hip = (x) => [x, 0.387, 0.037]
      const feet = (reach) => ({ lFoot: add(hip(0.14), mul(d, reach)), rFoot: add(hip(-0.14), mul(d, reach)) })
      const base = { pelvis: [0, 0.42, 0], spine: [-48, 0, 0], head: 25, ...knees([0.25, 0.707, -0.707]), ...toes([0.1, 0.707, -0.707]), lHand: [0.3, 0.36, 0.05], rHand: [-0.3, 0.36, 0.05], ...elbows([1, -0.3, 0]) }
      return [
        [{ ...base, ...feet(0.8) }, 0.3, 1.4],
        [{ ...base, ...feet(0.45) }, 0.2, 1.2],
      ]
    })(),
  },

  leg_extension: {
    primary: ['quads'],
    secondary: [],
    camera: { az: 80, el: 10 },
    props: (k) => {
      k.box([0, 0.47, 0.12], [0.38, 0.06, 0.6], k.M.pad)
      k.box([0, 0.23, 0.1], [0.08, 0.44, 0.3])
      k.slab(0.38, 0.08, k.M.pad).set([0, 0.52, -0.17], [0, 1.25, -0.22], true)
      k.box([0.26, 0.5, 0.45], [0.06, 0.06, 0.06], k.M.metal)
    },
    equipment: (k) => {
      const lever = k.rod(0.018)
      const roller = k.rod(0.045, k.M.pad)
      const pivot = [0.24, 0.55, 0.45]
      return (J) => {
        const a = mid(J.lAnkle, J.rAnkle)
        const dd = sub(a, mid(J.lKnee, J.rKnee))
        const l = Math.hypot(...dd)
        const front = [0, dd[2] / l, -dd[1] / l]
        const c = add(add(a, mul(dd, -0.05 / l)), mul(front, 0.075))
        roller.set(add(c, [0.2, 0, 0]), add(c, [-0.2, 0, 0]))
        lever.set(pivot, add(c, [0.2, 0, 0]))
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.6, 0], spine: [-5, 0, 0], lHand: [0.25, 0.5, 0.05], rHand: [-0.25, 0.5, 0.05], ...elbows([1, -0.5, -0.5]), ...knees([0, 1, 1]) }
      return [
        [{ ...base, lFoot: [0.1, 0.13, 0.48], rFoot: [-0.1, 0.13, 0.48] }, 0.3, 1.2],
        [{ ...base, lFoot: [0.1, 0.6, 0.85], rFoot: [-0.1, 0.6, 0.85], ...toes([0, 1, 0.2]) }, 0.45, 1.3],
      ]
    })(),
  },

  deadlift: {
    primary: ['glutes', 'hamstrings', 'lower_back'],
    secondary: ['quads', 'traps', 'forearms', 'lats'],
    camera: { az: 58, el: 10 },
    equipment: barInHands(0.2),
    steps: (() => {
      const feet = { ...standFeet(0.13, 0), ...knees([0.2, 0, 1]) }
      const bottom = { ...feet, pelvis: [0, 0.62, -0.25], spine: [62, 0, 0], head: -20, lHand: [0.24, 0.28, 0.1], rHand: [-0.24, 0.28, 0.1] }
      const top = { ...feet, pelvis: [0, 0.955, 0], spine: [3, 0, 0], lHand: hang('l', 0.08, 0.06), rHand: hang('r', 0.08, 0.06) }
      return [
        [bottom, 0.35, 1.4],
        [top, 0.3, 1.5],
      ]
    })(),
  },

  bench_press: {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders'],
    camera: { az: 66, el: 20 },
    props: (k) => flatBench(k, -0.95, 0.25),
    equipment: barInHands(0.2),
    steps: (() => {
      const base = { pelvis: [0, 0.55, 0], spine: [-90, 0, 0], lFoot: [0.25, 0.08, 0.45], rFoot: [-0.25, 0.08, 0.45], ...knees([0.3, 0, 1]), ...elbows([1, -0.8, 0]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.12, 0.52, 0.06]) }, 0.3, 1.4],
        [{ ...base, ...both(fromShoulder, [0.16, 0.17, 0.12]) }, 0.2, 1.2],
      ]
    })(),
  },

  db_bench_press: {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders'],
    camera: { az: 66, el: 20 },
    props: (k) => flatBench(k, -0.95, 0.25),
    equipment: pairOfDumbbells(),
    steps: (() => {
      const base = { pelvis: [0, 0.55, 0], spine: [-90, 0, 0], lFoot: [0.25, 0.08, 0.45], rFoot: [-0.25, 0.08, 0.45], ...knees([0.3, 0, 1]), ...elbows([1, -0.8, 0]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.04, 0.53, 0.05]) }, 0.3, 1.4],
        [{ ...base, ...both(fromShoulder, [0.2, 0.12, 0.08]) }, 0.2, 1.2],
      ]
    })(),
  },

  incline_db_press: {
    primary: ['chest'],
    secondary: ['shoulders', 'triceps'],
    camera: { az: 64, el: 14 },
    props: (k) => seatWithBack(k, 0.05, 50, [0, 0.46, -0.09], 0.8),
    equipment: pairOfDumbbells(),
    steps: (() => {
      const base = { pelvis: [0, 0.57, 0], spine: [-50, 0, 0], head: 15, lFoot: [0.22, 0.08, 0.5], rFoot: [-0.22, 0.08, 0.5], ...knees([0.3, 0.2, 1]), ...elbows([1, -1, -0.3]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.03, 0.53, 0.05]) }, 0.3, 1.4],
        [{ ...base, ...both(fromShoulder, [0.22, 0.06, -0.02]) }, 0.2, 1.2],
      ]
    })(),
  },

  pec_deck: {
    primary: ['chest'],
    secondary: ['shoulders'],
    camera: { az: 30, el: 16 },
    props: (k) => {
      seatWithBack(k, 0.05, 4, [0, 0.5, -0.14], 0.9, 0.5)
      k.box([0, 1.1, -0.34], [0.12, 2.2, 0.1])
      k.box([0, 2.0, -0.2], [0.6, 0.08, 0.2])
    },
    equipment: (k) => {
      const grips = [k.rod(0.022, k.M.pad), k.rod(0.022, k.M.pad)]
      const levers = [k.rod(0.016), k.rod(0.016)]
      return (J) => {
        for (const [i, s] of [[0, 'l'], [1, 'r']]) {
          const g = J[s + 'Grip']
          grips[i].set(add(g, [0, -0.12, 0]), add(g, [0, 0.12, 0]))
          levers[i].set([s === 'l' ? 0.2 : -0.2, 1.98, -0.15], add(g, [0, 0.12, 0]))
        }
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.6, 0], spine: [-4, 0, 0], lFoot: [0.18, 0.08, 0.45], rFoot: [-0.18, 0.08, 0.45], ...elbows([0.6, -1, 0]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.5, -0.02, 0.1]) }, 0.3, 1.3],
        [{ ...base, ...both(fromShoulder, [-0.12, -0.02, 0.48]) }, 0.45, 1.4],
      ]
    })(),
  },

  rear_delt_fly: {
    primary: ['rear_delts'],
    secondary: ['upper_back'],
    camera: { az: 200, el: 24 },
    props: (k) => {
      k.box([0, 0.5, 0], [0.36, 0.06, 0.4], k.M.pad)
      k.box([0, 0.25, 0], [0.08, 0.5, 0.3])
      k.box([0, 1.12, 0.21], [0.3, 0.42, 0.07], k.M.pad)
      k.box([0, 0.8, 0.29], [0.08, 0.7, 0.08])
    },
    equipment: (k) => {
      const grips = [k.rod(0.02), k.rod(0.02)]
      return (J) => {
        grips[0].set(add(J.lGrip, [0, -0.08, 0]), add(J.lGrip, [0, 0.08, 0]))
        grips[1].set(add(J.rGrip, [0, -0.08, 0]), add(J.rGrip, [0, 0.08, 0]))
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.6, -0.02], spine: [8, 0, 0], lFoot: [0.18, 0.08, 0.3], rFoot: [-0.18, 0.08, 0.3], ...elbows([0.3, 0.3, -1]) }
      return [
        [{ ...base, ...both(fromShoulder, [-0.1, -0.03, 0.5]) }, 0.25, 1.3],
        [{ ...base, ...both(fromShoulder, [0.52, -0.03, 0.08]) }, 0.45, 1.3],
      ]
    })(),
  },

  lat_pulldown: {
    primary: ['lats'],
    secondary: ['biceps', 'upper_back'],
    camera: { az: 36, el: 8 },
    props: (k) => {
      k.box([0, 0.5, 0], [0.4, 0.07, 0.4], k.M.pad)
      k.box([0, 0.25, 0], [0.08, 0.5, 0.3])
      k.box([0, 0.8, 0.3], [0.5, 0.08, 0.1], k.M.pad)
      k.box([0, 1.2, -0.38], [0.1, 2.4, 0.1])
      k.box([0, 2.38, -0.14], [0.1, 0.06, 0.52])
    },
    equipment: (k) => {
      const bar = k.rod(0.016)
      const cable = k.cable([0, 2.35, 0.08])
      return (J) => {
        const c = mid(J.lGrip, J.rGrip)
        const a = norm(sub(J.lGrip, J.rGrip))
        bar.set(add(c, mul(a, -0.55)), add(c, mul(a, 0.55)))
        cable(c)
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.6, 0], spine: [-10, 0, 0], head: 10, lFoot: [0.15, 0.08, 0.45], rFoot: [-0.15, 0.08, 0.45], ...elbows([1, -1, -0.1]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.16, 0.52, 0.06]) }, 0.3, 1.2],
        [{ ...base, ...both(fromShoulder, [0.12, 0.05, 0.12]) }, 0.35, 1.4],
      ]
    })(),
  },

  seated_cable_row: {
    primary: ['upper_back', 'lats'],
    secondary: ['biceps', 'rear_delts'],
    camera: { az: 72, el: 12 },
    props: (k) => {
      k.box([0, 0.43, 0], [0.36, 0.07, 0.5], k.M.pad)
      k.box([0, 0.2, 0], [0.08, 0.4, 0.3])
      k.box([0, 0.03, 0.5], [0.3, 0.06, 1.3])
      k.slab(0.4, 0.04).set([0, 0.12, 0.8], [0, 0.42, 0.65], true)
      k.box([0, 0.6, 1.05], [0.12, 1.2, 0.12])
    },
    equipment: (k) => {
      const handle = k.rod(0.016)
      const cable = k.cable([0, 0.42, 1.0])
      return (J) => {
        handle.set(J.lGrip, J.rGrip)
        cable(mid(J.lGrip, J.rGrip))
      }
    },
    steps: (() => {
      const base = { pelvis: [0, 0.55, 0], lFoot: [0.13, 0.28, 0.72], rFoot: [-0.13, 0.28, 0.72], ...toes([0, 0.6, 1]), ...knees([0.2, 1, 0.3]) }
      return [
        [{ ...base, spine: [18, 0, 0], ...both(fromShoulder, [-0.08, -0.12, 0.52]), ...elbows([0.3, -1, 0]) }, 0.25, 1.2],
        [{ ...base, spine: [-6, 0, 0], ...both(fromShoulder, [-0.08, -0.3, 0.12]), ...elbows([0.3, -0.2, -1]) }, 0.45, 1.3],
      ]
    })(),
  },

  barbell_row: {
    primary: ['upper_back', 'lats'],
    secondary: ['biceps', 'lower_back', 'rear_delts'],
    camera: { az: 66, el: 10 },
    equipment: barInHands(0.2),
    steps: (() => {
      const base = { pelvis: [0, 0.86, -0.22], spine: [55, 0, 0], head: -15, ...standFeet(0.13, 0.02), ...knees([0.2, 0, 1]) }
      return [
        [{ ...base, lHand: hang('l', 0.02, 0.06), rHand: hang('r', 0.02, 0.06) }, 0.25, 1.1],
        [{ ...base, ...both(onTrunk, [0.2, 0.2, 0.2]), ...elbows([0.3, 1, -0.6]) }, 0.4, 1.3],
      ]
    })(),
  },

  dumbbell_row: {
    primary: ['lats', 'upper_back'],
    secondary: ['biceps', 'rear_delts'],
    camera: { az: -88, el: 10 },
    props: (k) => flatBench(k, -0.55, 0.65, 0.45, 0.14),
    equipment: (k) => {
      const db = k.dumbbell(1)
      return (J) => db(J.rGrip, [0, 0, 1])
    },
    steps: (() => {
      const base = {
        pelvis: [0.02, 0.9, -0.02],
        spine: [80, 0, 0],
        pelvisRot: [40, 0, 0],
        head: -20,
        lFoot: [0.14, 0.52, -0.42],
        lKnee: [0, -1, 1],
        lToe: [0, -0.3, -1],
        rFoot: [-0.2, 0.08, -0.05],
        lHand: [0.16, 0.52, 0.5],
        lElbow: [0.3, 0, -1],
      }
      return [
        [{ ...base, rHand: hang('r', 0.02, 0.02), rElbow: [-0.2, 0, -1] }, 0.25, 1.2],
        [{ ...base, rHand: fromShoulder('r', [0, -0.22, -0.18]), rElbow: [-0.2, 1, -0.4] }, 0.4, 1.3],
      ]
    })(),
  },

  pull_up: {
    primary: ['lats', 'biceps'],
    secondary: ['upper_back', 'forearms', 'abs'],
    camera: { az: 40, el: 4 },
    props: (k) => {
      k.rod(0.016).set([-0.66, 2.25, 0], [0.66, 2.25, 0])
      k.box([0.62, 1.15, 0], [0.07, 2.3, 0.07])
      k.box([-0.62, 1.15, 0], [0.07, 2.3, 0.07])
      k.track([0, 2.35, 0])
    },
    steps: (() => {
      const base = { lHand: [0.3, 2.19, 0], rHand: [-0.3, 2.19, 0], lFoot: (T) => add(T.lHip, [0, -0.8, -0.12]), rFoot: (T) => add(T.rHip, [0, -0.8, -0.12]), ...knees([0, 0, 1]), lFootPitch: 35, rFootPitch: 35 }
      return [
        [{ ...base, pelvis: [0, 1.19, -0.02], spine: [-3, 0, 0], ...elbows([1, 0, 0.3]) }, 0.3, 1.3],
        [{ ...base, pelvis: [0, 1.58, -0.04], spine: [-8, 0, 0], head: 10, ...elbows([1, -0.2, 0.3]) }, 0.4, 1.4],
      ]
    })(),
  },

  push_up: {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders', 'abs'],
    camera: { az: 62, el: 16 },
    props: mat,
    steps: [
      [pushTop, 0.3, 1.2],
      [{ ...pushTop, ...lineBody(80, -0.95, 0.1, 0.1) }, 0.2, 1.1],
    ],
  },

  plank: {
    primary: ['abs'],
    secondary: ['shoulders', 'obliques'],
    camera: { az: 62, el: 16 },
    props: mat,
    steps: [
      [plankPose(79.6), 1.2, 1.2],
      [plankPose(78.9), 1.2, 1.2],
    ],
  },

  side_plank: {
    primary: ['obliques'],
    secondary: ['abs', 'glutes'],
    camera: { az: -90, el: 12 },
    props: (k) => k.box([0, 0.005, 0.35], [0.8, 0.01, 2.2], k.M.pad, false),
    steps: [
      [sidePlank(5), 0.3, 1.2],
      [sidePlank(16), 1.4, 1.2],
    ],
  },

  mountain_climber: {
    primary: ['abs'],
    secondary: ['shoulders', 'quads'],
    camera: { az: 62, el: 16 },
    props: mat,
    steps: (() => {
      const top = { ...pushTop, ...lineBody(66, -0.95, 0.1, 0.1) }
      const drive = (s) => ({ [s + 'Foot']: [s === 'l' ? 0.1 : -0.1, 0.18, -0.15], [s + 'Knee']: [0, -1, 0.6], [s + 'Toe']: [0, -0.6, 1] })
      return [
        [{ ...top, ...drive('l') }, 0.05, 0.35],
        [{ ...top, ...drive('r') }, 0.05, 0.35],
      ]
    })(),
  },

  jumping_jack: {
    primary: ['calves'],
    secondary: ['shoulders', 'quads'],
    camera: { az: 20, el: 8 },
    steps: (() => {
      const closed = { ...STAND, ...standFeet(0.1, 0.02), lHand: hang('l', 0.02, 0.06), rHand: hang('r', 0.02, 0.06) }
      const air = { pelvis: [0, 1.0, 0], spine: [0, 0, 0], lFoot: [0.2, 0.15, 0.02], rFoot: [-0.2, 0.15, 0.02], lFootPitch: 25, rFootPitch: 25, ...both(fromShoulder, [0.5, 0.18, 0]), ...elbows([0, -1, 0]) }
      const open = { pelvis: [0, 0.9, 0], spine: [0, 0, 0], lFoot: [0.32, 0.08, 0.02], rFoot: [-0.32, 0.08, 0.02], ...toes([0.3, 0, 1]), ...both(fromShoulder, [0.12, 0.52, 0]), ...elbows([1, 0, 0]) }
      return [
        [closed, 0.05, 0.25],
        [air, 0, 0.2],
        [open, 0.05, 0.25],
        [air, 0, 0.2],
      ]
    })(),
  },

  step_up: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'calves'],
    camera: { az: 70, el: 10 },
    props: (k) => k.box([0, 0.2, 0.42], [0.6, 0.4, 0.45]),
    steps: (() => {
      const arms = { lHand: hang('l', 0.04, 0.05), rHand: hang('r', 0.04, 0.05) }
      const floor = { ...STAND, ...arms }
      const oneUp = { pelvis: [0, 0.9, 0.05], spine: [12, 0, 0], lFoot: [0.11, 0.48, 0.38], rFoot: [-0.11, 0.08, 0.0], ...arms }
      const top = { pelvis: [0, 1.3, 0.36], spine: [3, 0, 0], lFoot: [0.11, 0.48, 0.38], rFoot: [-0.11, 0.5, 0.4], ...arms }
      return [
        [floor, 0.2, 0.7],
        [oneUp, 0.1, 1.0],
        [top, 0.35, 1.0],
        [oneUp, 0.1, 0.7],
      ]
    })(),
  },

  reverse_lunge: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'abs'],
    camera: { az: 72, el: 10 },
    steps: lungeSteps,
  },

  db_lunge: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'forearms'],
    camera: { az: 72, el: 10 },
    equipment: pairOfDumbbells(() => [0, 0, 1]),
    steps: lungeSteps,
  },

  glute_bridge: {
    primary: ['glutes'],
    secondary: ['hamstrings', 'lower_back'],
    camera: { az: 72, el: 16 },
    props: (k) => k.box([0, 0.005, 0.1], [0.8, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const arms = { lHand: [0.24, 0.04, 0.05], rHand: [-0.24, 0.04, 0.05], ...elbows([1, 0, 0]), ...knees([0, 1, 0.3]) }
      const down = { ...supine(0.15), ...arms }
      const up = { ...down, pelvis: [0, 0.38, 0.2], spine: [-118, 0, 0], pelvisRot: [-115, 0, 0], head: 28 }
      return [
        [down, 0.3, 1.1],
        [up, 0.8, 1.2],
      ]
    })(),
  },

  ankle_kickback: {
    primary: ['glutes'],
    secondary: ['hamstrings', 'lower_back'],
    camera: { az: 80, el: 16 },
    props: mat,
    equipment: (k) => {
      const w = [k.disc(0.05, 0.09), k.disc(0.05, 0.09)]
      return (J) => {
        w[0].set(add(J.lAnkle, mul(norm(sub(J.lKnee, J.lAnkle)), 0.05)), sub(J.lKnee, J.lAnkle))
        w[1].set(add(J.rAnkle, mul(norm(sub(J.rKnee, J.rAnkle)), 0.05)), sub(J.rKnee, J.rAnkle))
      }
    },
    steps: [
      [quadruped, 0.25, 1.1],
      [{ ...quadruped, lFoot: (T) => add(T.lHip, [0, 0.36, -0.42]), lKnee: [0, -1, -0.6], lToe: [0, 0.2, -1] }, 0.5, 1.2],
    ],
  },

  db_shoulder_press: {
    primary: ['shoulders'],
    secondary: ['triceps', 'traps'],
    camera: { az: 30, el: 8 },
    props: (k) => seatWithBack(k, 0.02, 5, [0, 0.47, -0.14], 0.8),
    equipment: pairOfDumbbells(),
    steps: (() => {
      const base = { pelvis: [0, 0.6, 0], spine: [-4, 0, 0], lFoot: [0.2, 0.08, 0.45], rFoot: [-0.2, 0.08, 0.45] }
      return [
        [{ ...base, ...both(fromShoulder, [0.2, 0.08, 0.03]), ...elbows([1, -1, 0]) }, 0.25, 1.3],
        [{ ...base, ...both(fromShoulder, [0.02, 0.53, 0.02]), ...elbows([1, -0.3, 0]) }, 0.35, 1.2],
      ]
    })(),
  },

  overhead_press: {
    primary: ['shoulders'],
    secondary: ['triceps', 'traps', 'abs'],
    camera: { az: 50, el: 8 },
    equipment: barInHands(0.2),
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.13, 0.02) }
      return [
        [{ ...base, ...both(fromShoulder, [0.06, 0.03, 0.15]), ...elbows([0.2, -1, 0.8]) }, 0.25, 1.3],
        [{ ...base, spine: [-2, 0, 0], ...both(fromShoulder, [0.08, 0.53, 0.0]), ...elbows([1, 0, 0]) }, 0.35, 1.2],
      ]
    })(),
  },

  db_lateral_raise: {
    primary: ['shoulders'],
    secondary: ['traps'],
    camera: { az: 18, el: 8 },
    equipment: pairOfDumbbells(() => [0, 0, 1]),
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.12, 0.02), spine: [3, 0, 0] }
      return [
        [{ ...base, lHand: hang('l', 0.08, 0.06), rHand: hang('r', 0.08, 0.06), ...elbows([0.4, 0, -1]) }, 0.25, 1.3],
        [{ ...base, ...both(fromShoulder, [0.53, -0.03, 0.1]), ...elbows([0, -0.2, -1]) }, 0.45, 1.4],
      ]
    })(),
  },

  db_curl: {
    primary: ['biceps'],
    secondary: ['forearms'],
    camera: { az: 50, el: 8 },
    equipment: pairOfDumbbells(),
    steps: [
      [curlDown(), 0.25, 1.1],
      [curlUp(), 0.4, 1.3],
    ],
  },

  hammer_curl: {
    primary: ['biceps', 'forearms'],
    secondary: [],
    camera: { az: 50, el: 8 },
    equipment: pairOfDumbbells(neutralAxis),
    steps: [
      [curlDown(), 0.25, 1.1],
      [curlUp(), 0.4, 1.3],
    ],
  },

  barbell_curl: {
    primary: ['biceps'],
    secondary: ['forearms'],
    camera: { az: 50, el: 8 },
    equipment: barInHands(0.17),
    steps: [
      [curlDown({ lHand: hang('l', 0.06, 0.03), rHand: hang('r', 0.06, 0.03) }), 0.25, 1.1],
      [curlUp(), 0.4, 1.3],
    ],
  },

  'cal-bottle-curl': {
    primary: ['biceps'],
    secondary: ['forearms'],
    camera: { az: 50, el: 8 },
    equipment: (k) => {
      const b = [k.disc(0.036, 0.21, k.M.bottle), k.disc(0.036, 0.21, k.M.bottle)]
      return (J) => {
        b[0].set(J.lGrip, neutralAxis(J, 'l'))
        b[1].set(J.rGrip, neutralAxis(J, 'r'))
      }
    },
    steps: [
      [curlDown(), 0.25, 1.1],
      [curlUp(), 0.4, 1.3],
    ],
  },

  triceps_pushdown: {
    primary: ['triceps'],
    secondary: [],
    camera: { az: 76, el: 8 },
    props: (k) => {
      k.box([0, 1.1, 0.56], [0.4, 2.2, 0.12])
      k.track([0, 2.2, 0.5])
    },
    equipment: (k) => {
      const ropes = [k.cable([0, 2.05, 0.42]), k.cable([0, 2.05, 0.42])]
      return (J) => {
        ropes[0](J.lGrip)
        ropes[1](J.rGrip)
      }
    },
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.13, -0.05), spine: [8, 0, 0] }
      return [
        [{ ...base, ...both(fromShoulder, [-0.08, -0.2, 0.24]), ...elbows([0.1, -0.4, -1]) }, 0.25, 1.1],
        [{ ...base, ...both(fromShoulder, [-0.06, -0.53, 0.08]), ...elbows([0.1, 0, -1]) }, 0.4, 1.2],
      ]
    })(),
  },

  farmer_carry: {
    primary: ['forearms', 'traps'],
    secondary: ['abs', 'obliques'],
    camera: { az: 70, el: 8 },
    linear: true,
    equipment: pairOfDumbbells(() => [0, 0, 1], 1.15),
    steps: gait({ stride: 0.2, lift: 0.12, arm: 0.03 }).map((p) => [p, 0, 0.32]),
  },

  treadmill_intervals: {
    primary: ['quads', 'calves'],
    secondary: ['hamstrings', 'glutes'],
    camera: { az: 72, el: 10 },
    linear: true,
    props: (k) => {
      k.box([0, -0.045, 0.05], [0.62, 0.1, 1.7])
      for (const x of [0.36, -0.36]) k.box([x, 0.55, 0.85], [0.05, 1.1, 0.05])
      k.box([0, 1.12, 0.86], [0.76, 0.1, 0.18])
    },
    steps: gait({ stride: 0.3, lift: 0.28, pelvisY: 0.94, bob: 0.03, spine: 8, arm: 0.2, armBend: true, extra: { ...elbows([0.1, -1, -0.2]) } }).map((p) => [p, 0, 0.2]),
  },

  bike_steady: {
    primary: ['quads'],
    secondary: ['hamstrings', 'calves', 'glutes'],
    camera: { az: 80, el: 10 },
    linear: true,
    props: (k) => {
      k.box([0, 0.86, -0.16], [0.16, 0.05, 0.26], k.M.pad)
      k.slab(0.06, 0.06).set([0, 0.84, -0.18], [0, 0.06, -0.08], true)
      k.box([0, 0.03, 0.15], [0.5, 0.06, 1.1])
      k.disc(0.22, 0.06).set([0, 0.32, 0.66], [1, 0, 0])
      k.slab(0.06, 0.06).set([0, 0.06, 0.6], [0, 1.02, 0.42], true)
      k.rod(0.016).set([-0.25, 1.06, 0.42], [0.25, 1.06, 0.42])
    },
    equipment: (k) => {
      const cranks = [k.rod(0.012), k.rod(0.012)]
      const c = [0, 0.3, 0.28]
      return (J) => {
        cranks[0].set([0.06, c[1], c[2]], add(J.lAnkle, [0.02, -0.07, 0.03]))
        cranks[1].set([-0.06, c[1], c[2]], add(J.rAnkle, [-0.02, -0.07, 0.03]))
      }
    },
    steps: (() => {
      const c = [0.3, 0.28]
      const r = 0.17
      const pedal = (x, phi) => [x, c[0] + r * Math.sin(phi) + 0.07, c[1] + r * Math.cos(phi) - 0.03]
      const base = { pelvis: [0, 0.95, -0.15], spine: [28, 0, 0], lHand: [0.2, 1.08, 0.42], rHand: [-0.2, 1.08, 0.42], ...elbows([0.5, -1, 0]), ...knees([0.1, 0.3, 1]), lFootPitch: 15, rFootPitch: 15 }
      return Array.from({ length: 8 }, (_, i) => {
        const phi = (i / 8) * Math.PI * 2
        return [{ ...base, lFoot: pedal(0.15, phi), rFoot: pedal(-0.15, phi + Math.PI) }, 0, 0.16]
      })
    })(),
  },

  rowing_machine: {
    primary: ['upper_back', 'quads'],
    secondary: ['lats', 'glutes', 'biceps'],
    camera: { az: 80, el: 12 },
    props: (k) => {
      k.box([0, 0.15, 0.0], [0.14, 0.06, 2.0])
      k.box([0, 0.35, 0.95], [0.3, 0.4, 0.25])
      k.slab(0.36, 0.03).set([0, 0.12, 0.66], [0, 0.4, 0.5], true)
      k.box([0, 0.06, -0.95], [0.4, 0.12, 0.1])
    },
    equipment: (k) => {
      const seat = k.slab(0.3, 0.05, k.M.pad)
      const handle = k.rod(0.016)
      const cable = k.cable([0, 0.42, 0.84])
      return (J) => {
        seat.set(add(J.P, [0, -0.13, -0.13]), add(J.P, [0, -0.13, 0.13]))
        handle.set(add(J.lGrip, [0.06, 0, 0]), add(J.rGrip, [-0.06, 0, 0]))
        cable(mid(J.lGrip, J.rGrip))
      }
    },
    steps: (() => {
      const feet = { lFoot: [0.11, 0.2, 0.58], rFoot: [-0.11, 0.2, 0.58], ...toes([0, 0.6, 1]), ...knees([0.2, 1, 0]) }
      const reach = both(fromShoulder, [-0.08, -0.12, 0.52])
      const catchP = { ...feet, pelvis: [0, 0.33, 0.08], spine: [28, 0, 0], ...reach, ...elbows([0.3, -1, 0]) }
      const legsDone = { ...catchP, pelvis: [0, 0.33, -0.27], spine: [22, 0, 0] }
      const finish = { ...legsDone, spine: [-18, 0, 0], ...both(fromShoulder, [-0.08, -0.32, 0.14]), ...elbows([0.4, -0.2, -1]) }
      const armsOut = { ...legsDone, spine: [-18, 0, 0] }
      const bodyOver = { ...legsDone, spine: [24, 0, 0] }
      return [
        [catchP, 0.05, 0.5],
        [legsDone, 0, 0.3],
        [finish, 0.1, 0.35],
        [armsOut, 0, 0.3],
        [bodyOver, 0, 0.7],
      ]
    })(),
  },

  'cal-bicycle-crunch': {
    primary: ['abs', 'obliques'],
    secondary: [],
    camera: { az: 60, el: 22 },
    props: (k) => k.box([0, 0.005, 0.2], [0.8, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const hand = { lHand: (T) => add(T.neckBase, T.Rs([0.13, 0.14, 0.04])), rHand: (T) => add(T.neckBase, T.Rs([-0.13, 0.14, 0.04])), ...elbows([1, 0.2, 0]) }
      const base = { ...supine(0.15), head: 14, ...hand }
      const side = (s) => {
        const l = s === 'l'
        return {
          ...base,
          spine: [-62, l ? -22 : 22, 0],
          lFoot: l ? [0.1, 0.38, 0.42] : [0.1, 0.42, 0.95],
          rFoot: l ? [-0.1, 0.42, 0.95] : [-0.1, 0.38, 0.42],
          lKnee: [0, 1, 0],
          rKnee: [0, 1, 0],
          ...toes([0, 0.35, 1]),
        }
      }
      return [
        [side('l'), 0.15, 0.75],
        [side('r'), 0.15, 0.75],
      ]
    })(),
  },
}

/** Home exercises that are the same movement as a gym one: same clip. */
export const MORE_ALIASES = {
  bodyweight_squat: ['cal-squat-basic'],
  sumo_squat: ['cal-sumo-squat'],
  push_up: ['cal-pushup'],
  plank: ['cal-plank'],
  side_plank: ['cal-side-plank'],
  jumping_jack: ['cal-jumping-jack'],
  reverse_lunge: ['cal-alternating-lunge'],
  glute_bridge: ['cal-glute-bridge'],
}
