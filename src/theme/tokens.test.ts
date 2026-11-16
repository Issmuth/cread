import { BUNDLED_FACES, matchWeight, resolveFont } from './fonts';
import { SPOOKY_COLOURS } from './generated/colours';
import { SPOOKY_PALETTE } from './generated/palette';
import { SPOOKY_SHADOWS } from './generated/shadows';
import { SPOOKY_SIZES } from './generated/sizes';
import { SPOOKY_TEXT } from './generated/text';
import { dayTokens, spookyTokens, type Tokens } from './tokens';

const groups = ['colour', 'text', 'shadow', 'gradient', 'size'] as const satisfies readonly (keyof Tokens)[];

describe('token sets', () => {
  it('have identical keys in both themes', () => {
    for (const g of groups) {
      expect(Object.keys(spookyTokens[g]).sort()).toEqual(Object.keys(dayTokens[g]).sort());
    }
  });

  it('keep the Day_Theme value wherever the Prototype has no spooky override (3.2)', () => {
    const overrides: Record<'colour' | 'shadow' | 'size', object> = {
      colour: { ...SPOOKY_PALETTE, ...SPOOKY_COLOURS },
      shadow: SPOOKY_SHADOWS,
      size: SPOOKY_SIZES,
    };
    for (const g of ['colour', 'shadow', 'size'] as const) {
      const day = dayTokens[g] as Record<string, unknown>;
      const spooky = spookyTokens[g] as Record<string, unknown>;
      for (const key of Object.keys(day)) {
        if (!(key in overrides[g])) expect(spooky[key]).toEqual(day[key]);
      }
    }
    for (const key of Object.keys(dayTokens.text) as (keyof typeof dayTokens.text)[]) {
      if (!(key in SPOOKY_TEXT)) expect(spookyTokens.text[key]).toEqual(dayTokens.text[key]);
    }
    expect(spookyTokens.size.screenPaddingTop).toBe(dayTokens.size.screenPaddingTop);
    expect(spookyTokens.colour.libcardBackground).toBe(dayTokens.colour.libcardBackground);
  });

  it('holds the palette of :root and html.spooky (3.1)', () => {
    expect(dayTokens.colour.paper).toBe('#d8c8b2');
    expect(spookyTokens.colour.paper).toBe('#2b2726');
    expect(dayTokens.colour.emberInk).toBe('#a13d0e');
    expect(spookyTokens.colour.emberInk).toBe('#f09252');
    expect(dayTokens.colour.hiRgb).toBe('255,255,255');
    expect(spookyTokens.colour.hiRgb).toBe('150,136,126');
    expect(dayTokens.font).toEqual({ display: 'Orbitron', ui: 'Montserrat', book: 'Literata', typed: 'Courier Prime' });
    expect(spookyTokens.font.display).toBe('Cinzel');
  });

  it('holds the 3.5 sizes', () => {
    const s = dayTokens.size;
    expect([s.btnMinHeight, s.btnBorderRadius, s.btnSmMinHeight, s.btnSmBorderRadius]).toEqual([52, 16, 44, 14]);
    expect([s.wellBorderWidth, s.wellBorderRadius, s.wellPadding]).toEqual([6, 30, 14]);
    expect([s.screenPaddingTop, s.screenPaddingHorizontal, s.screenPaddingBottom]).toEqual([58, 20, 112]);
    expect([s.tabsLeft, s.tabsRight, s.tabsBottom, s.tabsHeight, s.tabsBorderRadius, s.tabsBorderWidth]).toEqual([12, 12, 14, 66, 28, 5]);
  });

  it('resolves var() colours in shadows per theme (3.3)', () => {
    expect(dayTokens.shadow.well[0]).toEqual({ offsetX: 0, offsetY: 7, blurRadius: 12, spreadDistance: 0, color: 'rgba(0,0,0,0.6)', inset: true });
    expect(dayTokens.shadow.well[2].color).toBe('rgba(255,255,255,0.45)');
    expect(spookyTokens.shadow.well[2].color).toBe('rgba(150,136,126,0.3)');
    expect(dayTokens.shadow.pressVar).toEqual(dayTokens.shadow.press);
    expect(spookyTokens.shadow.btnCoal[1]).toMatchObject({ offsetY: 3, color: '#2b0806', inset: false });
  });

  it('holds gradients with their stops (3.4)', () => {
    expect(dayTokens.gradient.btnCream).toEqual([
      { kind: 'linear', repeating: false, angle: 180, stops: [{ colour: '#f4e9d5', positions: [] }, { colour: '#dccdb3', positions: [] }] },
    ]);
    expect(spookyTokens.gradient.btnCoal[0]).toMatchObject({ stops: [{ colour: '#8f2018' }, { colour: '#57110c' }] });
  });

  it('computes text styles as the cascade does (6.4, 6.5, 6.6, 6.8)', () => {
    expect(dayTokens.text.btn).toMatchObject({ role: 'display', family: 'Orbitron', weight: 700, fontSize: 14.5, letterSpacing: 0.435 });
    expect(dayTokens.text.btn.lineHeight).toBeUndefined();
    expect(dayTokens.text.wordmark).toMatchObject({ role: 'wordmark', family: 'Orbitron', weight: 800, fontSize: 44, letterSpacing: 6.16 });
    expect(spookyTokens.text.wordmark).toMatchObject({
      family: 'Cinzel Decorative',
      weight: 900,
      fontSize: 50,
      letterSpacing: 5,
      fontFamily: 'CinzelDecorative-900',
      textShadow: [
        { offsetX: 0, offsetY: 0, blurRadius: 22, color: 'rgba(232,116,47,0.5)' },
        { offsetX: 0, offsetY: 3, blurRadius: 0, color: '#000' },
      ],
    });
    expect(spookyTokens.text.btn).toMatchObject({ family: 'Cinzel', fontSize: 15.5, letterSpacing: 0.62, fontFamily: 'Cinzel-700' });
    expect(spookyTokens.text.title.fontSize).toBe(27);
    expect(spookyTokens.text.blockHeadH3).toMatchObject({ fontSize: 20, letterSpacing: 0.4 });
    expect(spookyTokens.text.nav2H2).toMatchObject({ fontSize: 20, letterSpacing: 0.4 });
    expect(spookyTokens.text.obH2).toMatchObject({ fontSize: 25, lineHeight: 28.75 });
    expect(spookyTokens.text.heroTxtH2.fontSize).toBe(19.5);
    expect(spookyTokens.text.bkTopH2.fontSize).toBe(19.5);
    expect([dayTokens.text.tab.fontSize, spookyTokens.text.tab.fontSize]).toEqual([13.5, 14.5]);
    expect([dayTokens.text.statB.fontSize, spookyTokens.text.statB.fontSize]).toEqual([22, 24]);
    expect(dayTokens.text.scrap).toMatchObject({ family: 'Literata', style: 'italic', fontFamily: 'Literata-400Italic' });
    // .lc-head sits inside .libcard in index.html and inherits its typed font
    expect(dayTokens.text.lcHead).toMatchObject({ role: 'typed', family: 'Courier Prime', weight: 700, fontFamily: 'CourierPrime-700' });
  });

  it('draws every Spooky_Theme display style in Cinzel (6.5)', () => {
    for (const t of Object.values(spookyTokens.text)) {
      if (t.role === 'display') expect(t.family).toBe('Cinzel');
    }
  });

  it('caps text scaling at 2.0 in both themes (3.10)', () => {
    expect(dayTokens.maxFontScale).toBe(2);
    expect(spookyTokens.maxFontScale).toBe(2);
  });
});

describe('fonts', () => {
  it('bundles 18 Prototype faces, Literata Italic and two typewriter faces', () => {
    expect(BUNDLED_FACES).toHaveLength(21);
    expect(new Set(BUNDLED_FACES.map((f) => f.name)).size).toBe(21);
  });

  it('matches weights the CSS way (6.9 examples)', () => {
    expect(resolveFont('Literata', 700)).toBe('Literata-600');
    expect(resolveFont('Literata', 500)).toBe('Literata-400');
    expect(resolveFont('Cinzel', 500)).toBe('Cinzel-600');
    expect(resolveFont('Atkinson Hyperlegible', 600)).toBe('AtkinsonHyperlegible-700');
    expect(resolveFont('Montserrat', 400)).toBe('Montserrat-500');
    expect(resolveFont('Orbitron', 600)).toBe('Orbitron-700');
    expect(resolveFont('Literata', 400, 'italic')).toBe('Literata-400Italic');
    expect(resolveFont('Literata', 600, 'italic')).toBe('Literata-400Italic');
    expect(resolveFont('Orbitron', 700, 'italic')).toBe('Orbitron-700');
    expect(matchWeight(300, [400, 700])).toBe(400);
    expect(matchWeight(300, [200, 700])).toBe(200);
    expect(matchWeight(450, [400, 600])).toBe(400);
    expect(matchWeight(450, [500, 600])).toBe(500);
    expect(() => matchWeight(400, [])).toThrow();
  });
});
