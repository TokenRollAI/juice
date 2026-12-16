/* Surface and foreground form a pair. Interpolating their RGB
 * channels independently can make a label disappear for several frames.
 * Coalesce nested providers in the same commit, before the next paint. */
const changed = new Set<Element>();
const paintProperty = /^(?:color|.+-color|box-shadow|text-shadow|fill|stroke)$/;

function flushPalette() {
  const roots = [...changed];
  changed.clear();
  for (const root of roots) {
    if (!root.isConnected || roots.some(other => other !== root && other.contains(root))) continue;
    for (const animation of root.getAnimations({ subtree: true })) {
      if (!('transitionProperty' in animation) || typeof animation.transitionProperty !== 'string') continue;
      if (!paintProperty.test(animation.transitionProperty) || animation.playState !== 'running') continue;
      // Leave gestures, spinners, keyframes and pre-existing host transitions alone.
      if (animation.startTime === null || animation.currentTime === 0) animation.finish();
    }
  }
}

/** Call after changing a custom palette. Providers handle theme and fill changes automatically. */
export function syncJuicePalette(root: Element | null) {
  if (!root?.getAnimations) return;
  if (!changed.size) queueMicrotask(flushPalette);
  changed.add(root);
}
