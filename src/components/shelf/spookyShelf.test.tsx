import { act, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';

import type { SpineSpec } from '@/domain';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { spookyTokens } from '@/theme/tokens';

import { Ledge } from './Ledge';
import { Niche } from './Niche';
import { Spine } from './Spine';

const HIDDEN = { includeHiddenElements: true } as const;

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

const spooky = () => useThemeStore.getState().update({ name: 'spooky' });
const CAROL: SpineSpec = { title: 'Christmas Carol', w: 32, h: 144, cloth: '#7a604a', titleColour: '#dec7a8' };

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
    // the bookend and skull are one image now (b4d443f)
    expect(screen.getByTestId('niche-end', HIDDEN)).toBeTruthy();
    expect(screen.getByTestId('niche-shelf-skull', HIDDEN)).toBeTruthy();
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
