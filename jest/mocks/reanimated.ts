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

interface FrameInfo {
  timestamp: number;
  timeSincePreviousFrame: number | null;
  timeSinceFirstFrame: number;
}

interface FrameEntry {
  callback: (info: FrameInfo) => void;
}

interface Measured {
  x: number;
  y: number;
  width: number;
  height: number;
  pageX: number;
  pageY: number;
}

/**
 * Frame callbacks run only when a test calls `__runFrame(timestamp)`; `__activeFrameCallbacks()`
 * counts the running ones. `measure()` returns `__setMeasure`'s rect (on view by default).
 */
const activeFrames = new Set<FrameEntry>();
const ON_VIEW: Measured = { x: 0, y: 0, width: 100, height: 40, pageX: 0, pageY: 100 };
let measured: Measured | null = ON_VIEW;

function box<T>(initial: T) {
  const b = {
    value: initial,
    get: () => b.value,
    set: (next: T) => {
      b.value = next;
    },
    modify: (modifier?: (value: T) => T) => {
      if (modifier) b.value = modifier(b.value);
    },
  };
  return b;
}

export function createReanimatedModule() {
  const { View, Text, ScrollView, Image } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useEffect, useRef } = jest.requireActual<typeof import('react')>('react');

  function useFrameCallback(callback: (info: FrameInfo) => void, autostart = true) {
    const entry = useRef<FrameEntry>({ callback });
    entry.current.callback = callback;
    const handle = useRef({
      isActive: false,
      callbackId: 0,
      setActive: (on: boolean) => {
        handle.current.isActive = on;
        if (on) activeFrames.add(entry.current);
        else activeFrames.delete(entry.current);
      },
    });
    useEffect(() => {
      if (autostart) handle.current.setActive(true);
      const current = entry.current;
      return () => {
        activeFrames.delete(current);
      };
    }, [autostart]);
    return handle.current;
  }

  function useAnimatedReaction<T>(prepare: () => T, react: (value: T, previous: T | null) => void) {
    useEffect(() => {
      react(prepare(), null);
    });
  }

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
    // Gesture Handler asks it of every config value.
    isSharedValue: (value: unknown) =>
      typeof value === 'object' &&
      value !== null &&
      'value' in value &&
      typeof (value as { get?: unknown }).get === 'function' &&
      typeof (value as { set?: unknown }).set === 'function',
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
    startMapper: (worklet: () => void) => {
      worklet();
      return 0;
    },
    stopMapper: () => {},
    runOnJS:
      <A extends unknown[], R>(fn: (...args: A) => R) =>
      (...args: A) =>
        fn(...args),
    runOnUI:
      <A extends unknown[], R>(fn: (...args: A) => R) =>
      (...args: A) => {
        fn(...args);
      },
    makeMutable: box,
    useFrameCallback,
    useAnimatedReaction,
    useAnimatedRef: () => useRef(null),
    measure: () => measured,
    __runFrame: (timestamp: number) => {
      for (const entry of [...activeFrames]) entry.callback({ timestamp, timeSincePreviousFrame: null, timeSinceFirstFrame: 0 });
    },
    __activeFrameCallbacks: () => activeFrames.size,
    __setMeasure: (rect: Measured | null) => {
      measured = rect;
    },
    __resetMeasure: () => {
      measured = ON_VIEW;
    },
  };
}
