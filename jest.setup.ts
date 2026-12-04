/**
 * Test_Suite setup (81.3, 81.4).
 * - Skia is mocked by `@shopify/react-native-skia/jestSetup.js` (see package.json `jest.setupFiles`)
 *   on top of the CanvasKit loaded by `jest/environment.js`.
 * - Camera, image picker, speech and clipboard are mocked at the module boundary.
 * - `expo-sqlite/kv-store` is replaced by an in-memory store, cleared before each test.
 * - `react-native-reanimated` is replaced by a stand-in (`jest/mocks/reanimated.ts`): its 4.7.1 module
 *   throws when imported under Jest.
 * - Stores start in the Day_Theme (`src/state/defaultTheme.ts`); the app itself opens spooky.
 * - `Date` is pinned to the Demo_Date; timers stay real so async tests behave normally.
 */
import { DEMO_DATE } from './jest/demoDate';

// The tests run on the Mock_Backend (a development build that asks for it, `src/data/backendConfig.ts`).
process.env.EXPO_PUBLIC_BACKEND = 'mock';

jest.mock('expo-camera', () => require('./jest/mocks/deviceModules').createCameraModule());
jest.mock('expo-image-picker', () =>
  require('./jest/mocks/deviceModules').createImagePickerModule()
);
jest.mock('expo-speech', () => require('./jest/mocks/deviceModules').createSpeechModule());
jest.mock('expo-clipboard', () => require('./jest/mocks/deviceModules').createClipboardModule());
jest.mock('expo-sqlite/kv-store', () => require('./jest/mocks/kvStore').createKvStoreModule());
// The suite was written against the Day_Theme: it starts by day; the app opens spooky (`defaultTheme.test.ts`).
jest.mock('./src/state/defaultTheme', () => ({ DEFAULT_THEME: 'day' }));
jest.mock('react-native-reanimated', () => require('./jest/mocks/reanimated').createReanimatedModule());

// Screen frames draw their contents and spooky layers in their first render (`useArrival` stages
// them over frames in the app; `requestAnimationFrame` is real here, outside `act`).
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('./src/components/frame/arrivalStaging').setStagedArrival(false);
// No Guide tour starts over a screen under test (`src/guide/guideRun.ts`); the Guide's own tests start them.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('./src/guide/guideRun').setGuideEnabled(false);
// The mocked Skia has no fonts: the reader lays its pages out with the stand-in widths at once.
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('./src/screens/reader/pagination/readingFaces').setFaceWait(0);

// Fake only `Date`, so `new Date()` and `Date.now()` return the Demo_Date until a
// test moves the clock with `jest.setSystemTime`.
jest.useFakeTimers({
  now: DEMO_DATE,
  doNotFake: [
    'hrtime',
    'nextTick',
    'performance',
    'queueMicrotask',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'requestIdleCallback',
    'cancelIdleCallback',
    'setImmediate',
    'clearImmediate',
    'setInterval',
    'clearInterval',
    'setTimeout',
    'clearTimeout',
  ],
});

beforeEach(() => {
  jest.setSystemTime(DEMO_DATE);
  require('expo-sqlite/kv-store').default.clearSync();
  require('expo-clipboard').__reset();
});
