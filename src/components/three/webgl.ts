/** Feature check for WebGL (cached). False in old browsers, blocked GPUs and some locked-down WebViews. */
let cached: boolean | undefined
export function hasWebGL(): boolean {
  if (cached !== undefined) return cached
  try {
    const canvas = document.createElement('canvas')
    cached = !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    cached = false
  }
  return cached
}
