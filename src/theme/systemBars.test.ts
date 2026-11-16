import { barContentOver, createBarRegistry, parseOpaqueHex, resolveBars, type BarState } from './systemBars';
import { dayTokens, spookyTokens } from './tokens';

describe('barContentOver (2.6, 2.10)', () => {
  test('Light_Background colours get dark content', () => {
    expect(barContentOver(dayTokens.colour.paper)).toBe('dark');
    expect(barContentOver(dayTokens.colour.aidsWrapPaperParchmentBackground)).toBe('dark'); // Aged
    expect(barContentOver(dayTokens.colour.aidsWrapPaperContrastBackground)).toBe('dark'); // Sharp
  });

  test('coal, well, Night paper and Spooky_Theme screens get light content', () => {
    expect(barContentOver(dayTokens.colour.coal)).toBe('light');
    expect(barContentOver(dayTokens.colour.well)).toBe('light');
    expect(barContentOver(dayTokens.colour.aidsWrapPaperNightBackground)).toBe('light');
    expect(barContentOver(spookyTokens.colour.paper)).toBe('light');
    expect(barContentOver(spookyTokens.colour.paperHi)).toBe('light');
    expect(barContentOver(spookyTokens.colour.coal)).toBe('light');
  });

  test('short hex is read; colours that are not opaque hex count as dark', () => {
    expect(parseOpaqueHex('#FFF')).toEqual([255, 255, 255]);
    expect(barContentOver('#fff')).toBe('dark');
    expect(barContentOver('rgba(255,255,255,0.5)')).toBe('light');
    expect(barContentOver('transparent')).toBe('light');
  });
});

describe('BarRegistry', () => {
  const day = dayTokens.colour.paper;
  const coal = dayTokens.colour.coal;

  test('uses the fallback until a request is pushed, then the latest request', () => {
    const registry = createBarRegistry({ top: day, bottom: day });
    expect(registry.current()).toEqual({ status: 'dark', statusHidden: false, navigation: 'dark' });
    const screen = registry.push({ top: coal, bottom: day });
    expect(registry.current()).toEqual({ status: 'light', statusHidden: false, navigation: 'dark' });
    const sheet = registry.push({ top: coal, bottom: coal });
    expect(registry.current().navigation).toBe('light');
    registry.remove(sheet);
    expect(registry.current()).toEqual(resolveBars({ top: coal, bottom: day }));
    registry.remove(screen);
    expect(registry.current()).toEqual(resolveBars({ top: day, bottom: day }));
  });

  test('an update keeps the entry in its place under later requests', () => {
    const registry = createBarRegistry({ top: day, bottom: day });
    const screen = registry.push({ top: day, bottom: day });
    registry.push({ top: coal, bottom: coal });
    registry.update(screen, { top: day, bottom: day, statusHidden: true });
    expect(registry.current()).toEqual({ status: 'light', statusHidden: false, navigation: 'light' });
  });

  test('notifies only when the resolved state changes, including a new fallback', () => {
    const registry = createBarRegistry({ top: day, bottom: day });
    const seen: BarState[] = [];
    const stop = registry.subscribe((state) => seen.push(state));
    registry.push({ top: '#e6d9c4', bottom: day }); // still light: no change
    registry.setFallback({ top: spookyTokens.colour.paper, bottom: spookyTokens.colour.paper }); // covered
    expect(seen).toEqual([]);
    const reader = registry.push({ top: day, bottom: day, statusHidden: true });
    registry.remove(reader);
    expect(seen).toEqual([
      { status: 'dark', statusHidden: true, navigation: 'dark' },
      { status: 'dark', statusHidden: false, navigation: 'dark' },
    ]);
    stop();
    registry.push({ top: coal, bottom: coal });
    expect(seen).toHaveLength(2);
  });
});
