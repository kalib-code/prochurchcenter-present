export type WindowKind = 'operator' | 'output' | 'stage' | 'lowerthirds'

/**
 * Determine which renderer "kind" this window is by inspecting the
 * URL hash. Each on-demand projector window has its own dedicated
 * route so the renderer code paths stay separate and we don't ship
 * the operator UI bundle into every projector window.
 */
export function windowKind(): WindowKind {
  const hash = window.location.hash
  if (hash.includes('lowerthirds')) return 'lowerthirds'
  if (hash.includes('stage')) return 'stage'
  if (hash.includes('output')) return 'output'
  return 'operator'
}
