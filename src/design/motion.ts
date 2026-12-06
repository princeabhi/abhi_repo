import type { MotiTransitionProp } from 'moti';

/**
 * Moti 0.30's transition typings predate Reanimated 4 / TS 6 and reject valid
 * configs. The runtime is compatible (Moti only uses withTiming/withSpring/
 * withRepeat etc., all present in Reanimated 4), so we build transitions here
 * and cast once instead of at every call site.
 */
export function timing(duration: number, extra: { delay?: number; loop?: boolean; repeatReverse?: boolean } = {}): MotiTransitionProp {
  return { type: 'timing', duration, ...extra } as unknown as MotiTransitionProp;
}

export function spring(extra: { delay?: number; damping?: number; stiffness?: number; mass?: number } = {}): MotiTransitionProp {
  return { type: 'spring', damping: 18, stiffness: 180, ...extra } as unknown as MotiTransitionProp;
}
