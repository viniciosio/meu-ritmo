// Third batch of our own animations: the substitutions and mobility exercises that students reach from
// "Substituições" in the exercise sheet. Same rules: posed from "Como fazer", no third-party material.
import { add, mul, norm, sub } from './rig.js'
import { STAND, elbows, fromShoulder, hands, hang, knees, lineBody, onTrunk, standFeet, supine, toes } from './poses.js'

const D = Math.PI / 180
const both = (fn, v) => hands(fn, v)
const mat = (k) => k.box([0, 0.005, -0.1], [0.75, 0.01, 2.0], k.M.pad, false)

/** Elastic band: one strand from each anchor to each hand (anchors are functions of the joints). */
const bands = (anchorL, anchorR) => (k) => {
  const s = [k.rod(0.007, k.M.cable), k.rod(0.007, k.M.cable)]
  return (J) => {
    s[0].set(anchorL(J), J.lGrip)
    s[1].set(anchorR(J), J.rGrip)
  }
}
const underFeet = bands((J) => add(J.lAnkle, [0, -0.07, 0.06]), (J) => add(J.rAnkle, [0, -0.07, 0.06]))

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

/** Push-up on the knees: body line from the knees, `theta` from vertical. */
const kneeLine = (theta) => {
  const knee = [0, 0.06, -0.45]
  const dir = [0, Math.cos(theta * D), Math.sin(theta * D)]
  return { pelvis: add(knee, mul(dir, 0.47)), spine: [theta, 0, 0], lFoot: [0.1, 0.2, -0.84], rFoot: [-0.1, 0.2, -0.84], ...knees([0, -1, 0]), ...toes([0, -0.2, -1]) }
}

/** Lying on the right side (head toward -z, chest toward -x), legs long. */
const sideLying = { pelvis: [0, 0.17, 0.2], spine: [-90, 90, 0], rFoot: [0, 0.075, 1.09], rToe: [-1, 0, 0.25], lToe: [-1, 0, 0.25], lKnee: [-1, 0, 0], rKnee: [-1, 0, 0], lHand: [-0.3, 0.05, -0.05], lElbow: [0, 1, 0], rHand: (T) => add(T.rShoulder, [0, 0.03, -0.5]) }

const pullUpBase = { lHand: [0.3, 2.19, 0], rHand: [-0.3, 2.19, 0], lFoot: (T) => add(T.lHip, [0, -0.8, -0.12]), rFoot: (T) => add(T.rHip, [0, -0.8, -0.12]), ...knees([0, 0, 1]), lFootPitch: 35, rFootPitch: 35 }

export const EXTRA = {
  split_squat: {
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings'],
    camera: { az: 72, el: 10 },
    steps: (() => {
      const feet = { lFoot: [0.11, 0.08, 0.3], rFoot: [-0.11, 0.12, -0.42], rFootPitch: 50, lKnee: [0, 0, 1], rKnee: [0, -1, 0.3], lHand: hang('l', 0.03, 0.05), rHand: hang('r', 0.03, 0.05) }
      return [
        [{ ...feet, pelvis: [0, 0.88, -0.05], spine: [3, 0, 0] }, 0.3, 1.2],
        [{ ...feet, pelvis: [0, 0.56, -0.07], spine: [4, 0, 0] }, 0.3, 1.2],
      ]
    })(),
  },

  single_leg_glute_bridge: {
    primary: ['glutes'],
    secondary: ['hamstrings'],
    camera: { az: 72, el: 16 },
    props: (k) => k.box([0, 0.005, 0.1], [0.8, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const arms = { lHand: [0.24, 0.04, 0.05], rHand: [-0.24, 0.04, 0.05], ...elbows([1, 0, 0]), lKnee: [0, 1, 0.3], rKnee: [0, 1, 0] }
      const down = { ...supine(0.15), ...arms, rFoot: [-0.14, 0.42, 0.86], rToe: [0, 0.4, 1] }
      const up = { ...down, pelvis: [0, 0.38, 0.2], spine: [-118, 0, 0], pelvisRot: [-115, 0, 0], head: 28, rFoot: [-0.14, 0.7, 0.86] }
      return [
        [down, 0.3, 1.1],
        [up, 0.8, 1.2],
      ]
    })(),
  },

  wall_sit: {
    primary: ['quads'],
    secondary: ['glutes'],
    camera: { az: 78, el: 8 },
    props: (k) => k.box([0, 1.0, -0.36], [0.9, 2.0, 0.06]),
    steps: (() => {
      const base = { spine: [0, 0, 0], lFoot: [0.12, 0.08, 0.27], rFoot: [-0.12, 0.08, 0.27], lHand: (T) => add(T.lHip, [0.03, 0.08, 0.3]), rHand: (T) => add(T.rHip, [-0.03, 0.08, 0.3]), ...elbows([0.5, -1, -0.5]) }
      return [
        [{ ...base, pelvis: [0, 0.82, -0.2] }, 0.3, 1.4],
        [{ ...base, pelvis: [0, 0.5, -0.2] }, 2.0, 1.4],
      ]
    })(),
  },

  ankle_side_raise: {
    primary: ['glutes'],
    secondary: ['obliques'],
    camera: { az: -62, el: 22 },
    props: (k) => k.box([0, 0.005, 0.3], [0.8, 0.01, 2.2], k.M.pad, false),
    equipment: (k) => {
      const w = k.disc(0.05, 0.09)
      return (J) => w.set(add(J.lAnkle, mul(norm(sub(J.lKnee, J.lAnkle)), 0.05)), sub(J.lKnee, J.lAnkle))
    },
    steps: [
      [{ ...sideLying, lFoot: [0, 0.22, 1.08] }, 0.3, 1.2],
      [{ ...sideLying, lFoot: [0, 0.5, 1.03] }, 0.5, 1.4],
    ],
  },

  incline_push_up: {
    primary: ['chest'],
    secondary: ['triceps', 'shoulders'],
    camera: { az: 66, el: 12 },
    props: (k) => {
      k.box([0, 0.41, 0.45], [0.9, 0.08, 0.3], k.M.pad)
      k.box([0.36, 0.19, 0.45], [0.06, 0.37, 0.26])
      k.box([-0.36, 0.19, 0.45], [0.06, 0.37, 0.26])
    },
    steps: (() => {
      const h = { lHand: [0.25, 0.49, 0.42], rHand: [-0.25, 0.49, 0.42], ...elbows([1, 0.2, -0.5]), ...toes([0, -0.6, 0.6]), head: -10 }
      return [
        [{ ...lineBody(48, -0.6, 0.1, 0.1), ...h }, 0.3, 1.2],
        [{ ...lineBody(58, -0.6, 0.1, 0.1), ...h }, 0.2, 1.1],
      ]
    })(),
  },

  knee_push_up: {
    primary: ['chest', 'triceps'],
    secondary: ['shoulders'],
    camera: { az: 62, el: 16 },
    props: mat,
    steps: (() => {
      const h = { lHand: [0.24, 0.05, 0.33], rHand: [-0.24, 0.05, 0.33], ...elbows([1, 0.2, -0.5]), head: -15 }
      return [
        [{ ...kneeLine(55), ...h }, 0.3, 1.2],
        [{ ...kneeLine(72), ...h }, 0.2, 1.1],
      ]
    })(),
  },

  pike_push_up: {
    primary: ['shoulders'],
    secondary: ['triceps', 'traps'],
    camera: { az: 80, el: 10 },
    props: mat,
    steps: (() => {
      const base = { lHand: [0.22, 0.05, 0.4], rHand: [-0.22, 0.05, 0.4], lFoot: [0.1, 0.1, -0.55], rFoot: [-0.1, 0.1, -0.55], ...toes([0, -1, 0.3]), ...elbows([0.4, 0, -1]), pelvisRot: [70, 0, 0] }
      return [
        [{ ...base, pelvis: [0, 0.9, -0.2], spine: [125, 0, 0], head: 10 }, 0.3, 1.3],
        [{ ...base, pelvis: [0, 0.82, -0.17], spine: [140, 0, 0], head: 10 }, 0.2, 1.2],
      ]
    })(),
  },

  bench_dip: {
    primary: ['triceps'],
    secondary: ['chest', 'shoulders'],
    camera: { az: 72, el: 10 },
    props: (k) => {
      k.box([0, 0.41, -0.3], [0.9, 0.08, 0.32], k.M.pad)
      k.box([0.36, 0.19, -0.3], [0.06, 0.37, 0.26])
      k.box([-0.36, 0.19, -0.3], [0.06, 0.37, 0.26])
    },
    steps: (() => {
      const base = { spine: [0, 0, 0], lHand: [0.2, 0.49, -0.16], rHand: [-0.2, 0.49, -0.16], lFoot: [0.12, 0.08, 0.55], rFoot: [-0.12, 0.08, 0.55], ...elbows([0.2, 0.2, -1]) }
      return [
        [{ ...base, pelvis: [0, 0.59, -0.1] }, 0.3, 1.2],
        [{ ...base, pelvis: [0, 0.33, -0.08] }, 0.2, 1.1],
      ]
    })(),
  },

  band_row: {
    primary: ['lats', 'upper_back'],
    secondary: ['biceps', 'rear_delts'],
    camera: { az: 78, el: 12 },
    props: mat,
    equipment: bands((J) => add(J.lAnkle, [0, 0, 0.1]), (J) => add(J.rAnkle, [0, 0, 0.1])),
    steps: (() => {
      const base = { pelvis: [0, 0.13, 0], spine: [5, 0, 0], pelvisRot: [-70, 0, 0], lFoot: [0.1, 0.08, 0.84], rFoot: [-0.1, 0.08, 0.84], ...toes([0, 1, 0.2]) }
      return [
        [{ ...base, ...both(fromShoulder, [-0.05, -0.33, 0.42]), ...elbows([0.3, -1, 0]) }, 0.25, 1.2],
        [{ ...base, spine: [-4, 0, 0], ...both(onTrunk, [0.12, 0.17, 0.2]), ...elbows([0.3, 0, -1]) }, 0.45, 1.3],
      ]
    })(),
  },

  band_pull_apart: {
    primary: ['rear_delts', 'upper_back'],
    secondary: ['traps'],
    camera: { az: 32, el: 18 },
    equipment: (k) => {
      const b = k.rod(0.007, k.M.cable)
      return (J) => b.set(J.lGrip, J.rGrip)
    },
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.12, 0.02) }
      return [
        [{ ...base, ...both(fromShoulder, [-0.13, -0.02, 0.53]), ...elbows([0.3, -1, 0]) }, 0.25, 1.2],
        [{ ...base, ...both(fromShoulder, [0.5, -0.02, 0.17]), ...elbows([0, -1, -0.3]) }, 0.45, 1.3],
      ]
    })(),
  },

  band_lat_pulldown: {
    primary: ['lats'],
    secondary: ['biceps', 'upper_back'],
    camera: { az: 200, el: 12 },
    props: mat,
    equipment: (k) => {
      const b = k.rod(0.007, k.M.cable)
      return (J) => b.set(J.lGrip, J.rGrip)
    },
    steps: (() => {
      const base = { pelvis: [0, 0.5, 0], spine: [0, 0, 0], lFoot: [0.1, 0.06, -0.42], rFoot: [-0.1, 0.06, -0.42], ...knees([0, -0.3, 1]), ...toes([0, -0.2, -1]) }
      return [
        [{ ...base, ...both(fromShoulder, [0.14, 0.51, 0.0]), ...elbows([1, -0.2, 0]) }, 0.25, 1.2],
        [{ ...base, ...both(fromShoulder, [0.32, 0.05, -0.1]), ...elbows([1, -1, -0.4]) }, 0.45, 1.3],
      ]
    })(),
  },

  negative_pull_up: {
    primary: ['lats', 'biceps'],
    secondary: ['upper_back', 'forearms'],
    camera: { az: 40, el: 4 },
    props: (k) => {
      k.rod(0.016).set([-0.66, 2.25, 0], [0.66, 2.25, 0])
      k.box([0.62, 1.15, 0], [0.07, 2.3, 0.07])
      k.box([-0.62, 1.15, 0], [0.07, 2.3, 0.07])
      k.track([0, 2.35, 0])
    },
    steps: [
      [{ ...pullUpBase, pelvis: [0, 1.58, -0.04], spine: [-8, 0, 0], head: 10, ...elbows([1, -0.2, 0.3]) }, 0.4, 4.0],
      [{ ...pullUpBase, pelvis: [0, 1.19, -0.02], spine: [-3, 0, 0], ...elbows([1, 0, 0.3]) }, 0.4, 1.0],
    ],
  },

  band_overhead_press: {
    primary: ['shoulders'],
    secondary: ['triceps'],
    camera: { az: 30, el: 8 },
    equipment: underFeet,
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.13, 0.02) }
      return [
        [{ ...base, ...both(fromShoulder, [0.12, 0.04, 0.1]), ...elbows([1, -1, 0.3]) }, 0.25, 1.3],
        [{ ...base, ...both(fromShoulder, [0.04, 0.53, 0.02]), ...elbows([1, -0.3, 0]) }, 0.35, 1.2],
      ]
    })(),
  },

  band_lateral_raise: {
    primary: ['shoulders'],
    secondary: [],
    camera: { az: 18, el: 8 },
    equipment: underFeet,
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.12, 0.02), spine: [3, 0, 0] }
      return [
        [{ ...base, lHand: hang('l', 0.06, 0.07), rHand: hang('r', 0.06, 0.07), ...elbows([0.4, 0, -1]) }, 0.25, 1.3],
        [{ ...base, ...both(fromShoulder, [0.53, -0.03, 0.1]), ...elbows([0, -0.2, -1]) }, 0.45, 1.4],
      ]
    })(),
  },

  band_curl: {
    primary: ['biceps'],
    secondary: ['forearms'],
    camera: { az: 50, el: 8 },
    equipment: underFeet,
    steps: (() => {
      const base = { ...STAND, ...standFeet(0.12, 0.02) }
      return [
        [{ ...base, lHand: hang('l', 0.05, 0.04), rHand: hang('r', 0.05, 0.04), ...elbows([0.1, -0.5, -1]) }, 0.25, 1.1],
        [{ ...base, ...both(fromShoulder, [0.03, -0.07, 0.14]), ...elbows([0.1, -1, -0.6]) }, 0.4, 1.3],
      ]
    })(),
  },

  band_triceps_extension: {
    primary: ['triceps'],
    secondary: [],
    camera: { az: 72, el: 8 },
    equipment: (k) => {
      const b = k.rod(0.007, k.M.cable)
      return (J) => b.set(add(J.rAnkle, [0, -0.07, -0.02]), add(J.lGrip, mul(sub(J.rGrip, J.lGrip), 0.5)))
    },
    steps: (() => {
      const base = { pelvis: [0, 0.95, 0.03], spine: [2, 0, 0], lFoot: [0.11, 0.08, 0.14], rFoot: [-0.11, 0.08, -0.22], rFootPitch: 20 }
      const top = { ...base, lHand: (T) => [0.035, T.lShoulder[1] + 0.53, T.lShoulder[2] + 0.04], rHand: (T) => [-0.035, T.rShoulder[1] + 0.53, T.rShoulder[2] + 0.04], ...elbows([0.3, 0, 1]) }
      const low = { ...base, lHand: (T) => [0.035, T.lShoulder[1] + 0.12, T.lShoulder[2] - 0.17], rHand: (T) => [-0.035, T.rShoulder[1] + 0.12, T.rShoulder[2] - 0.17], ...elbows([0.25, 1, 0.55]) }
      return [
        [low, 0.25, 1.2],
        [top, 0.35, 1.4],
      ]
    })(),
  },

  step_jack: {
    primary: ['calves'],
    secondary: ['shoulders'],
    camera: { az: 18, el: 8 },
    steps: (() => {
      const closed = { ...STAND, ...standFeet(0.1, 0.02), lHand: hang('l', 0.02, 0.06), rHand: hang('r', 0.02, 0.06) }
      const arms = { ...both(fromShoulder, [0.14, 0.51, 0]), ...elbows([1, 0, 0]) }
      const out = (s) => (s === 'l' ? { pelvis: [0.06, 0.92, 0], spine: [0, 0, 0], lFoot: [0.36, 0.08, 0.02], rFoot: [-0.1, 0.08, 0.02], lToe: [0.3, 0, 1], ...arms } : { pelvis: [-0.06, 0.92, 0], spine: [0, 0, 0], rFoot: [-0.36, 0.08, 0.02], lFoot: [0.1, 0.08, 0.02], rToe: [-0.3, 0, 1], ...arms })
      return [
        [closed, 0.1, 0.45],
        [out('l'), 0.15, 0.45],
        [closed, 0.1, 0.45],
        [out('r'), 0.15, 0.45],
      ]
    })(),
  },

  high_knees: {
    primary: ['quads'],
    secondary: ['calves', 'abs'],
    camera: { az: 70, el: 8 },
    steps: (() => {
      const up = (s) => {
        const l = s === 'l'
        return {
          pelvis: [0, 0.96, 0],
          spine: [-2, 0, 0],
          lFoot: l ? [0.1, 0.5, 0.4] : [0.1, 0.09, 0],
          rFoot: l ? [-0.1, 0.09, 0] : [-0.1, 0.5, 0.4],
          lFootPitch: l ? 20 : 30,
          rFootPitch: l ? 30 : 20,
          lHand: fromShoulder('l', [0.03, -0.3, l ? -0.18 : 0.2]),
          rHand: fromShoulder('r', [0.03, -0.3, l ? 0.2 : -0.18]),
          ...elbows([0.1, -1, -0.2]),
        }
      }
      return [
        [up('l'), 0.02, 0.3],
        [up('r'), 0.02, 0.3],
      ]
    })(),
  },

  cat_cow: {
    primary: ['lower_back'],
    secondary: ['upper_back'],
    camera: { az: 80, el: 12 },
    props: mat,
    steps: [
      [{ ...quadruped, pelvis: [0, 0.6, -0.02], spine: [94, 0, 0], pelvisRot: [110, 0, 0], head: 45 }, 0.6, 1.8],
      [{ ...quadruped, pelvis: [0, 0.54, -0.02], spine: [82, 0, 0], pelvisRot: [68, 0, 0], head: -40 }, 0.6, 1.8],
    ],
  },

  worlds_greatest_stretch: {
    primary: ['glutes', 'hamstrings'],
    secondary: ['upper_back', 'quads'],
    camera: { az: 60, el: 24 },
    props: mat,
    steps: (() => {
      const legs = { lFoot: [0.16, 0.08, 0.35], rFoot: [-0.1, 0.12, -0.75], rFootPitch: 60, lKnee: [0.3, 0, 1], rKnee: [0, -1, 0] }
      const down = { ...legs, pelvis: [0, 0.48, -0.25], spine: [70, 0, 0], head: -10, lHand: [0.36, 0.05, 0.34], rHand: [-0.14, 0.05, 0.32], ...elbows([1, 0, 0]) }
      const open = { ...down, spine: [70, 55, 0], head: -10, lHand: (T) => add(T.lShoulder, [0, 0.54, 0.02]), lElbow: [1, 0, 0] }
      return [
        [down, 0.4, 1.3],
        [open, 0.9, 1.4],
      ]
    })(),
  },

  hip_flexor_stretch: {
    primary: ['quads'],
    secondary: ['glutes'],
    camera: { az: 80, el: 10 },
    props: mat,
    steps: (() => {
      const base = { spine: [-3, 0, 0], lFoot: [0.11, 0.08, 0.45], rFoot: [-0.11, 0.08, -0.5], lKnee: [0, 0, 1], rKnee: [0, -1, 0], rToe: [0, -0.3, -1], lHand: (T) => add(T.lHip, [0.06, 0.12, 0.02]), rHand: (T) => add(T.rHip, [-0.06, 0.12, 0.02]), ...elbows([1, -0.2, -0.5]) }
      return [
        [{ ...base, pelvis: [0, 0.5, -0.05] }, 0.5, 1.4],
        [{ ...base, pelvis: [0, 0.47, 0.06], spine: [-6, 0, 0] }, 1.6, 1.4],
      ]
    })(),
  },

  thoracic_rotation: {
    primary: ['upper_back'],
    secondary: ['obliques'],
    camera: { az: -40, el: 48 },
    props: (k) => k.box([0, 0.005, 0.2], [1.4, 0.01, 1.8], k.M.pad, false),
    steps: (() => {
      const base = {
        pelvis: [0, 0.2, 0.2],
        pelvisRot: [-90, 90, 0],
        lFoot: [-0.43, 0.29, 0.62],
        rFoot: [-0.43, 0.1, 0.62],
        ...toes([0, 0, 1]),
        lKnee: [-1, 0, 0],
        rKnee: [-1, 0, 0],
        rHand: (T) => [T.rShoulder[0] - 0.54, 0.05, T.rShoulder[2]],
        rElbow: [0, -1, 0],
      }
      const closed = { ...base, spine: [-90, 90, 0], lHand: (T) => [T.lShoulder[0] - 0.52, T.lShoulder[1] - 0.05, T.lShoulder[2]], lElbow: [0, 1, 0] }
      const open = { ...base, spine: [-90, 25, 0], head: 0, lHand: (T) => add(T.lShoulder, [0.45, -0.2, 0]), lElbow: [0, 1, 0] }
      return [
        [closed, 0.4, 1.6],
        [open, 1.0, 1.6],
      ]
    })(),
  },

  hamstring_stretch: {
    primary: ['hamstrings'],
    secondary: ['lower_back'],
    camera: { az: 70, el: 14 },
    props: mat,
    steps: (() => {
      const base = { pelvis: [0, 0.13, 0], pelvisRot: [-70, 0, 0], lFoot: [0.1, 0.08, 0.84], lToe: [0, 1, 0.2], rFoot: [0.0, 0.08, 0.3], rKnee: [-1, 0.2, 0], rToe: [1, 0, 0.3] }
      return [
        [{ ...base, spine: [5, 0, 0], lHand: [0.14, 0.17, 0.35], rHand: [-0.02, 0.17, 0.33], ...elbows([0.5, -1, 0]) }, 0.4, 1.6],
        [{ ...base, spine: [45, 0, 0], head: -10, lHand: [0.13, 0.13, 0.68], rHand: [0.03, 0.13, 0.66], ...elbows([0.5, -1, 0]) }, 1.6, 1.6],
      ]
    })(),
  },

  child_pose: {
    primary: ['lower_back'],
    secondary: ['lats'],
    camera: { az: 90, el: 16 },
    props: mat,
    steps: (() => {
      const legs = { lFoot: [0.12, 0.06, -0.24], rFoot: [-0.12, 0.06, -0.24], ...knees([0.15, -1, 1]), ...toes([0, -0.2, -1]) }
      const kneel = { ...legs, pelvis: [0, 0.36, -0.14], spine: [8, 0, 0], lHand: (T) => add(T.lHip, [0.04, 0.03, 0.3]), rHand: (T) => add(T.rHip, [-0.04, 0.03, 0.3]), ...elbows([0.3, -1, 0]) }
      const rest = { ...legs, pelvis: [0, 0.27, -0.17], spine: [108, 0, 0], head: 10, lHand: [0.18, 0.05, 0.82], rHand: [-0.18, 0.05, 0.82], ...elbows([0.3, 1, 0]) }
      return [
        [kneel, 0.4, 1.8],
        [rest, 2.0, 1.6],
      ]
    })(),
  },
}
