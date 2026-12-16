// Shared by the DOM, React and Vue. Derived by pnpm tokens:build.
export const juiceEase = [0.22, 1, 0.36, 1] as const;
export const juiceTiming = {
  press: { duration: 64, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  expand: { duration: 340, easing: 'cubic-bezier(0.32, 0, 0.2, 1)' },
  collapse: { duration: 270, easing: 'cubic-bezier(0.32, 0, 0.28, 1)' },
  shift: { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  swap: { duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  paint: { duration: 180, easing: 'cubic-bezier(0.22, 0.72, 0.24, 1)' },
  pressScale: 0.965,
  minPress: 104,
} as const;

export const juiceBounce = {
  type: 'spring',
  stiffness: 280,
  damping: 20,
  mass: 0.9,
} as const;
