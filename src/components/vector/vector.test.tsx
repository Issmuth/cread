import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { useThemeStore } from '@/state/theme';
import { applyTheme } from '@/theme/applyTheme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens, spookyTokens } from '@/theme/tokens';

import { classProps, numericProps, prepareArt, scopeProps } from './artTree';
import { ART } from './generated/art';
import { ICONS } from './generated/icons';
import { Icon } from './Icon';
import { IconStyleProvider } from './IconSizeContext';
import { Bookend, Ornament, ORNAMENT_GILT, Signature, Skull } from './VectorArt';

interface Json {
  readonly type: string;
  readonly props: Record<string, unknown>;
  readonly children: readonly (Json | string)[] | null;
}

function nodes(tree: unknown): Json[] {
  if (tree === null || tree === undefined) return [];
  const list = (Array.isArray(tree) ? tree : [tree]) as Json[];
  return list.flatMap((n) => [n, ...nodes((n.children ?? []).filter((c): c is Json => typeof c !== 'string'))]);
}

const ofType = (tree: unknown, type: string): Json[] => nodes(tree).filter((n) => n.type === type);

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

beforeEach(() => {
  useThemeStore.getState().reset();
});

describe('Icon (7.2, 7.4, 7.5)', () => {
  test('draws the symbol unchanged at 1em of the initial font, in ink, hidden from screen readers', async () => {
    await draw(<Icon name="caret-left" testID="icon" />);
    const icon = screen.getByTestId('icon', { includeHiddenElements: true });
    expect(icon.props).toMatchObject({
      width: 16,
      height: 16,
      fill: dayTokens.colour.ink,
      vbWidth: 256,
      vbHeight: 256,
      accessible: false,
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    const paths = ofType(screen.toJSON(), 'RNSVGPath');
    expect(paths.map((p) => p.props.d)).toEqual(ICONS['caret-left'].paths);
    expect(screen.queryByTestId('icon')).toBeNull();
  });

  test('takes size and colour from the context, inheriting what a nested context leaves out', async () => {
    await draw(
      <IconStyleProvider size={dayTokens.size.tabIconFontSize}>
        <Icon name="books" testID="tab" />
        <IconStyleProvider colour="ember">
          <Icon name="fire-simple" testID="streak" />
          <Icon name="x" testID="own" size={12} colour="gold" />
        </IconStyleProvider>
      </IconStyleProvider>,
    );
    const get = (id: string) => screen.getByTestId(id, { includeHiddenElements: true }).props;
    expect(get('tab')).toMatchObject({ width: 24, height: 24, fill: dayTokens.colour.ink });
    expect(get('streak')).toMatchObject({ width: 24, fill: dayTokens.colour.ember });
    expect(get('own')).toMatchObject({ width: 12, fill: dayTokens.colour.gold });
  });

  test('follows the theme', async () => {
    await draw(<Icon name="ghost" testID="icon" />);
    await act(async () => applyTheme('spooky'));
    expect(screen.getByTestId('icon', { includeHiddenElements: true }).props.fill).toBe(spookyTokens.colour.ink);
  });
});

describe('Vector_Art (7.3, 7.4)', () => {
  test('gives each drawing its own gradient, clip and filter ids', async () => {
    await draw(
      <>
        <Skull />
        <Skull />
      </>,
    );
    const tree = screen.toJSON();
    // Per skull: 7 gradients, 2 filters and 1 clip path.
    const named = nodes(tree).filter((n) => typeof n.props.name === 'string');
    const names = named.map((n) => n.props.name as string);
    expect(names).toHaveLength(20);
    expect(new Set(names).size).toBe(20);
    expect(names.filter((n) => n.startsWith('skC-'))).toHaveLength(2);
    // Each drawing's references point at its own definitions.
    const groups = ofType(tree, 'RNSVGGroup').filter((n) => typeof n.props.clipPath === 'string');
    expect(groups.map((g) => g.props.clipPath)).toEqual(names.filter((n) => n.startsWith('skC-')));
  });

  test('sizes the skull and bookend from the CSS width and the viewBox ratio, hidden from screen readers', async () => {
    await draw(
      <>
        <Skull testID="skull" />
        <Bookend testID="bookend" />
      </>,
    );
    const skull = screen.getByTestId('skull', { includeHiddenElements: true }).props;
    expect(skull).toMatchObject({ width: 92, height: (92 * 472) / 380, importantForAccessibility: 'no-hide-descendants' });
    expect(screen.getByTestId('bookend', { includeHiddenElements: true }).props).toMatchObject({ width: 34, height: 150 });
  });

  test('strokes the signatures in the theme ink of `.sig`', async () => {
    await draw(<Signature which={2} testID="sig" />);
    const sig = () => screen.getByTestId('sig', { includeHiddenElements: true }).props;
    expect(sig()).toMatchObject({ width: 92, height: 28, vbWidth: 56 });
    const group = () => ofType(screen.toJSON(), 'RNSVGGroup')[0].props;
    expect(group().propList).toEqual(expect.arrayContaining(['fill', 'stroke', 'strokeWidth']));
    expect(group().strokeWidth).toBe(dayTokens.size.sigStrokeWidth);
    await act(async () => applyTheme('spooky'));
    expect(group().strokeWidth).toBe(spookyTokens.size.sigStrokeWidth);
  });

  test('swaps each Ornament for its night tool and tints the gilt', async () => {
    await draw(<Ornament kind="b" tint="#112233" testID="orn" />);
    const circles = () => ofType(screen.toJSON(), 'RNSVGCircle');
    expect(circles()).toHaveLength(5);
    await act(async () => applyTheme('spooky'));
    expect(circles()).toHaveLength(0);
    const [moon] = ofType(screen.toJSON(), 'RNSVGPath');
    expect(moon.props.d).toBe(ART.ornNb.children[0].props.d);
  });
});

describe('artTree', () => {
  test('suffixes ids and url references, and drops pathLength', () => {
    expect(scopeProps({ id: 'skC', clipPath: 'url(#skC)', fill: 'url(#skB)', pathLength: '1', d: 'M0 0' }, 'r1')).toEqual({
      id: 'skC-r1',
      clipPath: 'url(#skC-r1)',
      fill: 'url(#skB-r1)',
      d: 'M0 0',
    });
  });

  test('applies classes after attributes, later classes winning', () => {
    const table = { a: { fill: 'red', stroke: 'blue' }, b: { fill: 'green' } };
    expect(classProps('a b', table)).toEqual({ fill: 'green', stroke: 'blue' });
    expect(classProps(undefined, table)).toEqual({});
    const [node] = prepareArt([{ tag: 'path', className: 'b', props: { fill: '#000', d: 'M0 0' } }], 'x', table);
    expect(node.props).toEqual({ fill: 'green', d: 'M0 0' });
  });

  test('reads leading-dot SVG numbers as numbers', () => {
    expect(numericProps({ offset: '.34', opacity: '0.3', cx: '38%', id: '1', d: 'M0 0' })).toEqual({
      offset: 0.34,
      opacity: 0.3,
      cx: '38%',
      id: '1',
      d: 'M0 0',
    });
  });

  test('every Ornament source is drawn in the gilt that tinting replaces', () => {
    for (const name of ['ornA', 'ornB', 'ornC', 'ornNa', 'ornNb', 'ornNc'] as const) {
      const art = ART[name];
      const fills = [art.props.fill, ...art.children.map((c) => c.props.fill)];
      expect(fills).toContain(ORNAMENT_GILT);
    }
  });
});
