import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import { ART } from '@/components/vector/generated/art';
import type { SpineSpec } from '@/domain';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { spookyTokens } from '@/theme/tokens';

import { Ledge } from './Ledge';
import { Niche } from './Niche';
import { Spine } from './Spine';

const HIDDEN = { includeHiddenElements: true } as const;

interface Json {
  readonly type: string;
  readonly props: Record<string, unknown>;
  readonly children: readonly (Json | string)[] | null;
}

function nodes(tree: unknown): Json[] {
  if (tree === null || tree === undefined || typeof tree === 'string') return [];
  const list = (Array.isArray(tree) ? tree : [tree]) as Json[];
  return list.flatMap((n) => [n, ...nodes(n.children ?? [])]);
}

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

const spooky = () => useThemeStore.getState().update({ name: 'spooky' });
const CAROL: SpineSpec = { title: 'Christmas Carol', w: 32, h: 144, cloth: '#7a604a', titleColour: '#dec7a8' };
const EMMA: SpineSpec = { title: 'Emma', w: 36, h: 136, cloth: '#b21716', titleColour: '#ffa073', binding: 'hubs' };

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('the Spooky_Theme Niche (68.4, 68.5, 8.9)', () => {
  test('after dark the wall is plaster with the oak plank along its foot', async () => {
    spooky();
    await draw(<Niche mode="fixed" testID="niche" />);
    expect(screen.getByTestId('texture-plaster', HIDDEN)).toBeTruthy();
    const [plank] = spookyTokens.gradient.niche;
    expect(plank).toMatchObject({ kind: 'linear', angle: 0 });
    expect(screen.queryByTestId('niche-end', HIDDEN)).toBeNull();
  });

  test('by day the wall has no plaster', async () => {
    await draw(<Niche mode="fixed" />);
    expect(screen.queryByTestId('texture-plaster', HIDDEN)).toBeNull();
  });

  test('an ended Niche ends its row with the bookend and the skull, after dark only', async () => {
    await draw(
      <Niche variant="short" ended>
        <Spine book={CAROL} done />
      </Niche>,
    );
    expect(screen.queryByTestId('niche-end', HIDDEN)).toBeNull();
    await act(async () => spooky());
    await draw(
      <Niche variant="short" ended>
        <Spine book={CAROL} done />
      </Niche>,
    );
    expect(screen.getByTestId('niche-bookend', HIDDEN).props).toMatchObject({ width: 34 });
    expect(screen.getByTestId('niche-skull', HIDDEN).props).toMatchObject({ width: 92 });
  });

  test('a Covers plank is never ended', async () => {
    spooky();
    await draw(<Niche mode="covers" ended />);
    expect(screen.queryByTestId('niche-end', HIDDEN)).toBeNull();
  });

  test('every Ledge is the oak board after dark', async () => {
    spooky();
    await draw(<Ledge testID="ledge" />);
    expect(spookyTokens.size.nicheNextLedgeHeight).toBe(24);
    expect(StyleSheet.flatten(screen.getByTestId('ledge').props.style)).toMatchObject({ height: 24, marginHorizontal: -6 });
  });
});

describe('the Spooky_Theme Ornaments on Spines (14.8)', () => {
  test('after dark a hubs Spine stamps the bat in place of the star, twice, in its title colour', async () => {
    spooky();
    await draw(<Spine book={EMMA} />);
    const marks = screen.getAllByTestId('spine-ornament', HIDDEN);
    expect(marks).toHaveLength(2);
    const paths = nodes(screen.toJSON()).filter((n) => n.type === 'RNSVGPath');
    const bat = ART.ornNa.children[0].props.d;
    expect(paths.filter((p) => p.props.d === bat)).toHaveLength(2);
  });
});
