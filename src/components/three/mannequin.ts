/**
 * Stylized, procedural mannequin for the didactic muscle map. Not an anatomical model:
 * each muscle region is a simple ellipsoid placed over a neutral body. Units ≈ meters, y up, facing +z.
 */
import type { MuscleId } from '@/catalog/types'

export type Vec3 = [number, number, number]

export interface BodyPart {
  shape: 'capsule' | 'sphere' | 'box'
  position: Vec3
  /** capsule: [radius, length]; sphere: [radius]; box: [w, h, d] */
  size: number[]
  scale?: Vec3
  rotation?: Vec3
}

export interface MuscleRegion {
  muscle: MuscleId
  position: Vec3
  scale: Vec3
}

/** Neutral body (graphite). */
export const BODY: BodyPart[] = [
  { shape: 'sphere', position: [0, 1.7, 0], size: [0.105] }, // head
  { shape: 'capsule', position: [0, 1.57, 0], size: [0.05, 0.06] }, // neck
  { shape: 'capsule', position: [0, 1.3, 0], size: [0.16, 0.3], scale: [1.25, 1, 0.72] }, // torso
  { shape: 'sphere', position: [0, 0.97, 0], size: [0.16], scale: [1.15, 0.75, 0.8] }, // pelvis
  ...([-1, 1] as const).flatMap((s): BodyPart[] => [
    { shape: 'capsule', position: [s * 0.27, 1.31, 0], size: [0.048, 0.22], rotation: [0, 0, s * 0.08] }, // upper arm
    { shape: 'capsule', position: [s * 0.3, 1.05, 0.01], size: [0.04, 0.2], rotation: [0, 0, s * 0.05] }, // forearm
    { shape: 'sphere', position: [s * 0.31, 0.88, 0.015], size: [0.045], scale: [0.8, 1.1, 0.6] }, // hand
    { shape: 'capsule', position: [s * 0.1, 0.67, 0], size: [0.075, 0.3] }, // thigh
    { shape: 'capsule', position: [s * 0.1, 0.29, 0], size: [0.055, 0.3] }, // shin
    { shape: 'box', position: [s * 0.1, 0.035, 0.045], size: [0.085, 0.06, 0.2] }, // foot
  ]),
]

const mirror = (muscle: MuscleId, x: number, y: number, z: number, scale: Vec3): MuscleRegion[] => [
  { muscle, position: [-x, y, z], scale },
  { muscle, position: [x, y, z], scale },
]

/** Muscle regions (front: +z, back: -z). Every MuscleId used by the catalog has at least one region. */
export const REGIONS: MuscleRegion[] = [
  ...mirror('chest', 0.085, 1.4, 0.095, [0.105, 0.072, 0.05]),
  { muscle: 'abs', position: [0, 1.17, 0.1], scale: [0.095, 0.15, 0.045] },
  ...mirror('obliques', 0.15, 1.16, 0.055, [0.045, 0.11, 0.06]),
  ...mirror('shoulders', 0.245, 1.465, 0.015, [0.072, 0.07, 0.07]),
  ...mirror('rear_delts', 0.245, 1.465, -0.035, [0.062, 0.06, 0.05]),
  { muscle: 'traps', position: [0, 1.52, -0.055], scale: [0.16, 0.065, 0.055] },
  { muscle: 'upper_back', position: [0, 1.38, -0.095], scale: [0.14, 0.08, 0.045] },
  ...mirror('lats', 0.125, 1.27, -0.075, [0.08, 0.14, 0.055]),
  { muscle: 'lower_back', position: [0, 1.06, -0.1], scale: [0.09, 0.08, 0.04] },
  ...mirror('biceps', 0.272, 1.32, 0.03, [0.042, 0.085, 0.035]),
  ...mirror('triceps', 0.272, 1.32, -0.03, [0.045, 0.095, 0.035]),
  ...mirror('forearms', 0.3, 1.07, 0.012, [0.044, 0.095, 0.042]),
  ...mirror('glutes', 0.08, 0.93, -0.095, [0.085, 0.09, 0.06]),
  ...mirror('quads', 0.1, 0.68, 0.04, [0.07, 0.155, 0.05]),
  ...mirror('hamstrings', 0.1, 0.68, -0.04, [0.066, 0.15, 0.05]),
  ...mirror('adductors', 0.045, 0.72, 0.0, [0.03, 0.11, 0.05]),
  ...mirror('calves', 0.1, 0.31, -0.035, [0.05, 0.11, 0.045]),
]

export type ViewPreset = 'front' | 'side' | 'back'
export const CAMERA_TARGET: Vec3 = [0, 0.9, 0]
// FOV 30° at 3.9 m shows ~2.1 m of height: the whole 1.8 m figure with margin
const DIST = 3.9
const H = 1.05
/** Camera azimuth (radians) for each preset, around the y axis. */
export const PRESET_AZIMUTH: Record<ViewPreset, number> = { front: 0, side: Math.PI / 2, back: Math.PI }
export function cameraPosition(azimuth: number): Vec3 {
  return [Math.sin(azimuth) * DIST, H, Math.cos(azimuth) * DIST]
}
