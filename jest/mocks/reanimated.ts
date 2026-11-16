/**
 * Stand-in for `react-native-reanimated` under Jest, registered in `jest.setup.ts`.
 *
 * Reanimated 4.7.1 cannot be imported under Jest: its JS module's `setCSSEventHandler` throws during
 * initialisation, and its own `mock.js` imports the same entry. The animation runtime is replaced at
 * the module boundary: shared values are plain boxes, animations land on their target at once (and
 * call their completion callback with `true`), animated components are the plain components.
 * A test can still override it with its own `jest.mock('react-native-reanimated', ...)`.
 */
import type { ComponentType } from 'react';

type Finished = ((finished: boolean) => void) | undefined;

export function createReanimatedModule() {
  const { View, Text, ScrollView, Image } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useRef } = jest.requireActual<typeof import('react')>('react');

  const identity = (t: number) => t;
  const curve = () => identity;
  const Easing = {
    linear: identity,
    ease: identity,
    quad: identity,
    cubic: identity,
    bezier: curve,
    in: curve,
    out: curve,
    inOut: curve,
  };

  function useSharedValue<T>(initial: T) {
    const box = useRef({
      value: initial,
      get: () => box.current.value,
      set: (next: T) => {
        box.current.value = next;
      },
    });
    return box.current;
  }

  function land<T>(target: T, done?: Finished): T {
    done?.(true);
    return target;
  }

  return {
    __esModule: true,
    default: {
      View,
      Text,
      ScrollView,
      Image,
      createAnimatedComponent: <P,>(component: ComponentType<P>) => component,
    },
    createAnimatedComponent: <P,>(component: ComponentType<P>) => component,
    Easing,
    ReduceMotion: { System: 'system', Always: 'always', Never: 'never' },
    useSharedValue,
    useAnimatedStyle: (worklet: () => object) => worklet(),
    useAnimatedProps: (worklet: () => object) => worklet(),
    useDerivedValue: <T,>(worklet: () => T) => {
      const value = worklet();
      return { value, get: () => value };
    },
    useReducedMotion: () => false,
    withTiming: <T,>(target: T, _config?: unknown, done?: Finished) => land(target, done),
    withSpring: <T,>(target: T, _config?: unknown, done?: Finished) => land(target, done),
    withDelay: <T,>(_ms: number, animation: T) => animation,
    withSequence: <T,>(...animations: T[]) => animations[animations.length - 1],
    withRepeat: <T,>(animation: T) => animation,
    cancelAnimation: () => {},
    runOnJS:
      <A extends unknown[], R>(fn: (...args: A) => R) =>
      (...args: A) =>
        fn(...args),
  };
}
