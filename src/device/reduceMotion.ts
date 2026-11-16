/**
 * The operating system's reduce-motion setting as an external store (71.1).
 * One AccessibilityInfo listener is kept while anything subscribes; the value follows changes at once.
 */
import { AccessibilityInfo } from 'react-native';

let enabled = false;
let subscription: { remove: () => void } | null = null;
const listeners = new Set<() => void>();

function set(value: boolean): void {
  if (value === enabled) return;
  enabled = value;
  listeners.forEach((listener) => listener());
}

export function subscribeOsReduceMotion(listener: () => void): () => void {
  listeners.add(listener);
  if (subscription === null) {
    subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    AccessibilityInfo.isReduceMotionEnabled().then(set, () => {
      // Unknown setting: keep motion on, as the OS default.
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && subscription !== null) {
      subscription.remove();
      subscription = null;
    }
  };
}

export function osReduceMotionEnabled(): boolean {
  return enabled;
}
