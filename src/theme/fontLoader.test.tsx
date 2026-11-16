import { act, render, screen } from '@testing-library/react-native';

import {
  FONT_LOAD_TIMEOUT_MS,
  fontRegistrySnapshot,
  loadFaces,
  recordFontLoad,
  resetFontRegistry,
  type Schedule,
} from './fontLoader';
import { BUNDLED_FACES, resolveFace } from './fonts';
import { nativeTextStyle } from './textStyle';
import { ThemedText } from './ThemedText';
import { ThemeProvider } from './ThemeProvider';
import { dayTokens } from './tokens';
import { startFontLoading } from './useFontsReady';

/** A deadline the test fires by hand, so the 5 s timeout is deterministic. */
function manualDeadline() {
  let run: (() => void) | null = null;
  let delay = -1;
  const schedule: Schedule = (fn, ms) => {
    run = fn;
    delay = ms;
    return () => {
      run = null;
    };
  };
  return { schedule, fire: () => run?.(), delay: () => delay, pending: () => run !== null };
}

const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

afterEach(() => {
  resetFontRegistry();
});

describe('Font_Loader (6.1, 6.3, 6.7, 6.10)', () => {
  it('loads each of the 21 bundled faces on its own, under its registered name', async () => {
    const asked: string[] = [];
    const warn = jest.fn();
    const deadline = manualDeadline();
    const report = await loadFaces(
      async (name) => {
        asked.push(name);
      },
      { warn, schedule: deadline.schedule },
    );
    expect(asked).toEqual(BUNDLED_FACES.map((f) => f.name));
    expect(asked).toHaveLength(21);
    expect(new Set(asked).size).toBe(21);
    expect(report).toEqual({ loaded: asked, failed: [] });
    expect(warn).not.toHaveBeenCalled();
    expect(deadline.delay()).toBe(FONT_LOAD_TIMEOUT_MS);
    expect(deadline.pending()).toBe(false);
  });

  it('fails only the face that rejects, with one warning naming family, weight and style', async () => {
    const warn = jest.fn();
    const report = await loadFaces(
      (name) => (name === 'Literata-400Italic' ? Promise.reject(new Error('bad file')) : Promise.resolve()),
      { warn, schedule: manualDeadline().schedule },
    );
    expect(report.failed).toEqual([{ face: resolveFace('Literata', 400, 'italic'), reason: 'error' }]);
    expect(report.loaded).toHaveLength(20);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('Literata 400 italic failed to load');
  });

  it('counts a load that throws synchronously as failed', async () => {
    const warn = jest.fn();
    const report = await loadFaces(
      (name) => {
        if (name === 'Orbitron-500') throw new Error('sync');
        return Promise.resolve();
      },
      { warn, schedule: manualDeadline().schedule },
    );
    expect(report.failed.map((f) => f.face.name)).toEqual(['Orbitron-500']);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('settles at the 5 s deadline, failing every face still loading, and ignores late results', async () => {
    const warn = jest.fn();
    const deadline = manualDeadline();
    let releaseCinzel: () => void = () => undefined;
    const slow = new Set(['Cinzel-900', 'CourierPrime-700']);
    const pending = loadFaces(
      (name) =>
        slow.has(name)
          ? new Promise<void>((resolve) => {
              if (name === 'Cinzel-900') releaseCinzel = resolve;
            })
          : Promise.resolve(),
      { warn, schedule: deadline.schedule },
    );
    await flush();
    expect(warn).not.toHaveBeenCalled();
    deadline.fire();
    const report = await pending;
    releaseCinzel();
    await flush();
    expect(report.failed).toEqual([
      { face: resolveFace('Cinzel', 900), reason: 'timeout' },
      { face: resolveFace('Courier Prime', 700), reason: 'timeout' },
    ]);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn.mock.calls.map((c) => c[0])).toEqual([
      expect.stringContaining('Cinzel 900 normal did not load within 5 s'),
      expect.stringContaining('Courier Prime 700 normal did not load within 5 s'),
    ]);
  });

  it('loads the real bundled assets through expo-font and marks the registry ready', async () => {
    const report = await startFontLoading();
    expect(report.loaded.length + report.failed.length).toBe(21);
    expect(fontRegistrySnapshot().ready).toBe(true);
  });
});

describe('platform font fallback (6.7)', () => {
  it('keeps the bundled face for text whose face loaded', () => {
    const style = nativeTextStyle(dayTokens.text.btn, new Set(['Literata-400']));
    expect(style.fontFamily).toBe('Orbitron-700');
    expect(style.fontWeight).toBeUndefined();
    expect(style.fontStyle).toBeUndefined();
  });

  it('draws text whose face failed in the platform font at the same weight and style', () => {
    expect(nativeTextStyle(dayTokens.text.btn, new Set(['Orbitron-700']))).toMatchObject({
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: dayTokens.text.btn.fontSize,
    });
    expect(nativeTextStyle(dayTokens.text.btn, new Set(['Orbitron-700'])).fontFamily).toBeUndefined();
    expect(nativeTextStyle(dayTokens.text.scrap, new Set(['Literata-400Italic']))).toMatchObject({
      fontWeight: '400',
      fontStyle: 'italic',
    });
  });

  it('switches ThemedText to the fallback when the Font_Loader reports the face failed', async () => {
    await render(
      <ThemeProvider>
        <ThemedText textStyle="btn">Start reading</ThemedText>
      </ThemeProvider>,
    );
    expect(screen.getByText('Start reading')).toHaveStyle({ fontFamily: 'Orbitron-700' });
    await act(async () => {
      recordFontLoad({
        loaded: [],
        failed: [{ face: resolveFace('Orbitron', 700), reason: 'timeout' }],
      });
    });
    const text = screen.getByText('Start reading');
    expect(text).toHaveStyle({ fontWeight: '700', fontStyle: 'normal' });
    expect(text).not.toHaveStyle({ fontFamily: 'Orbitron-700' });
  });
});
