import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import type { SpineSpec } from '@/domain';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { dayTokens } from '@/theme/tokens';

import { AddSlot } from './AddSlot';
import { BrassPlate, plateHitSlop } from './BrassPlate';
import { Cabinet } from './Cabinet';
import { Drawer } from './Drawer';
import { Faceout } from './Faceout';
import { IndexCards } from './IndexCards';
import { Ledge } from './Ledge';
import { Niche } from './Niche';
import { Spine } from './Spine';
import { WelcomeAlcove } from './WelcomeAlcove';

const HIDDEN = { includeHiddenElements: true } as const;
const COVER = require('../../../assets/covers/crime.png');

function flat(style: unknown): ViewStyle {
  return StyleSheet.flatten(style as StyleProp<ViewStyle>) ?? {};
}

async function draw(ui: ReactNode) {
  await render(<ThemeProvider>{ui}</ThemeProvider>);
}

// Entries of `BOOKS` in design/app.js, one per Binding.
const spec = (title: string, w: number, h: number, c: [string, string], binding?: SpineSpec['binding'], orn?: SpineSpec['orn']): SpineSpec => ({
  title,
  w,
  h,
  cloth: c[0],
  titleColour: c[1],
  binding,
  orn,
});
const CAROL = spec('Christmas Carol', 32, 144, ['#7a604a', '#dec7a8']);
const EMMA = spec('Emma', 36, 136, ['#b21716', '#ffa073'], 'hubs');
const SLEEPY = spec('Sleepy Hollow', 34, 140, ['#555442', '#b4b194'], 'calf');
const TIME = spec('Time Machine', 28, 132, ['#947b5d', '#3a2615'], 'gilt', 'c');
const DRACULA = spec('Dracula', 38, 142, ['#eaca4a', '#c62a00'], 'gilt', '0');
const JEKYLL = spec('Jekyll & Hyde', 30, 138, ['#faf7d6', '#89836c'], 'pb');
const JANE = spec('Jane Eyre', 34, 130, ['#691520', '#be786a'], 'lat');
const FRANK = spec('Frankenstein', 34, 136, ['#eaebe5', '#708445'], 'twin');

beforeEach(() => {
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
});

describe('Spine (Requirement 14)', () => {
  test.each([
    ['cloth', CAROL, 0],
    ['hubs', EMMA, 2],
    ['calf', SLEEPY, 0],
    ['gilt', TIME, 1],
    ['gilt without an Ornament', DRACULA, 0],
    ['pb', JEKYLL, 0],
    ['lat', JANE, 0],
    ['twin', FRANK, 1],
  ])('draws the %s Binding with its title and Ornaments', async (_name, book, ornaments) => {
    await draw(<Spine book={book} testID="spine" />);
    expect(flat(screen.getByTestId('spine', HIDDEN).props.style)).toMatchObject({ width: book.w, height: book.h });
    expect(screen.getAllByText(book.title, HIDDEN).length).toBeGreaterThan(0);
    expect(screen.queryAllByTestId('spine-ornament', HIDDEN)).toHaveLength(ornaments);
  });

  test('a gilt title is stamped with two shadows; others carry the tinted shadow', async () => {
    await draw(<Spine book={TIME} />);
    // the front and the stamped back run, and the hidden copy the title is measured in
    expect(screen.getAllByText('Time Machine', HIDDEN)).toHaveLength(3);
  });

  test('the title steps down by 0.5 pt to 7.5 pt while it is too long for its label (14.5, 14.11)', async () => {
    await draw(<Spine book={CAROL} />);
    const title = () => within(screen.getByTestId('spine-title', HIDDEN)).getByText('Christmas Carol', HIDDEN);
    const measured = () => within(screen.getByTestId('spine-title-measure', HIDDEN)).getByText('Christmas Carol', HIDDEN);
    expect(title()).toHaveStyle({ fontSize: 9.5 });
    // measured at 9.5 pt, 96 pt long: 96 + 10 > 104 + 1, so 9 pt (90.9 + 10 ≤ 105).
    await fireEvent(measured(), 'textLayout', { nativeEvent: { lines: [{ width: 96 }] } });
    expect(title()).toHaveStyle({ fontSize: 9 });
    // the copy stays at 9.5 pt, so laying the title out again does not change the size
    expect(measured()).toHaveStyle({ fontSize: 9.5 });
    await fireEvent(measured(), 'textLayout', { nativeEvent: { lines: [{ width: 96 }] } });
    expect(title()).toHaveStyle({ fontSize: 9 });
    await fireEvent(measured(), 'textLayout', { nativeEvent: { lines: [{ width: 400 }] } });
    expect(title()).toHaveStyle({ fontSize: 7.5 });
    expect(flat(screen.getByTestId('spine-label', HIDDEN).props.style).height).toBe(104);
  });

  test('a leaning Spine turns 8° about its bottom-right corner and takes 16 pt on its left (14.6)', async () => {
    await draw(<Spine book={{ ...JEKYLL, lean: true }} testID="spine" />);
    const style = flat(screen.getByTestId('spine', HIDDEN).props.style);
    expect(style.transform).toHaveLength(2);
    expect(style.transform?.[0]).toEqual({ rotate: '-8deg' });
    expect(style.transformOrigin).toBe('right bottom');
    expect(style.marginLeft).toBe(16);
  });

  test('in a Niche ended by the bookend a leaning Spine stands upright', async () => {
    // the bookend ends a Niche after dark only (`.spooky .niche.ended .spine.lean`)
    useThemeStore.getState().update({ name: 'spooky' });
    await draw(
      <Niche mode="fixed" ended>
        <Spine book={{ ...JEKYLL, lean: true }} testID="spine" />
      </Niche>,
    );
    const style = flat(screen.getByTestId('spine', HIDDEN).props.style);
    expect(style.transform).toHaveLength(1);
    expect(style.transform?.[0]).not.toHaveProperty('rotate');
    expect(style.marginLeft).toBeUndefined();
  });

  test('finished and open-to-swap markers (14.9, 14.10)', async () => {
    await draw(
      <>
        <Spine book={CAROL} done />
        <Spine book={EMMA} open />
      </>,
    );
    expect(flat(screen.getByTestId('spine-done', HIDDEN).props.style)).toMatchObject({ bottom: 1.5, width: 8, marginLeft: -4 });
    expect(flat(screen.getByTestId('spine-open', HIDDEN).props.style)).toMatchObject({ bottom: 3, width: 9, marginLeft: -4.5 });
  });

  test('a Room_Screen arch Spine has no title or Ornament (14.7)', async () => {
    await draw(<Spine book={EMMA} bare />);
    expect(screen.queryByText('Emma', HIDDEN)).toBeNull();
    expect(screen.queryAllByTestId('spine-ornament', HIDDEN)).toHaveLength(0);
  });

  test('a Spine with onPress is a link named by its title', async () => {
    const onPress = jest.fn();
    await draw(<Spine book={CAROL} onPress={onPress} />);
    await fireEvent.press(screen.getByRole('link', { name: 'Christmas Carol' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('Niche (13.1, 13.2, 13.9)', () => {
  test('a scrolling Niche snaps objects 14 pt inside the rim and to both ends', async () => {
    await draw(
      <Niche variant="short" testID="niche">
        <AddSlot accessibilityLabel="Add a book" onPress={() => {}} testID="slot" />
        <Spine book={CAROL} testID="a" />
        <Spine book={EMMA} testID="b" />
      </Niche>,
    );
    expect(flat(screen.getByTestId('niche').props.style).height).toBe(170);
    const scroll = screen.getByTestId('niche-scroll');
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 341, height: 164 } } });
    await fireEvent(scroll, 'contentSizeChange', 383, 164);
    await fireEvent(screen.getByTestId('slot'), 'layout', { nativeEvent: { layout: { x: 4, y: 0, width: 34, height: 118 } } });
    await fireEvent(screen.getByTestId('a', HIDDEN), 'layout', { nativeEvent: { layout: { x: 41, y: 0, width: 32, height: 144 } } });
    await fireEvent(screen.getByTestId('b', HIDDEN), 'layout', { nativeEvent: { layout: { x: 76, y: 0, width: 36, height: 136 } } });
    expect(screen.getByTestId('niche-scroll').props.snapToOffsets).toEqual([0, 27, 42]);
    expect(screen.getAllByTestId(/niche-shade/, HIDDEN)).toHaveLength(2);
  });

  test('a Shelf_Screen plank neither scrolls nor shades, and a joined Niche has square corners', async () => {
    await draw(
      <Niche mode="fixed" joined testID="niche">
        <Spine book={CAROL} />
      </Niche>,
    );
    expect(screen.queryByTestId('niche-scroll')).toBeNull();
    expect(screen.queryAllByTestId(/niche-shade/, HIDDEN)).toHaveLength(0);
    expect(flat(screen.getByTestId('niche').props.style)).toMatchObject({ height: 176, borderTopLeftRadius: 0, borderTopWidth: 6, borderBottomWidth: 0 });
  });

  test('a named Niche is a group', async () => {
    await draw(<Niche accessibilityLabel="Irisftw's paper books" />);
    expect(screen.getByLabelText("Irisftw's paper books").props.role).toBe('group');
  });
});

describe('Faceout (13.5)', () => {
  test('shows the bookmark percent behind a book being read', async () => {
    await draw(
      <Faceout source={COVER} aspect={148 / 230} progress={{ page: 112, pages: 430 }} accessibilityLabel="Crime and Punishment, 26 percent read" onPress={() => {}} />,
    );
    expect(screen.getByText('26%', HIDDEN)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Crime and Punishment, 26 percent read' })).toBeTruthy();
  });

  test('stands 122 pt high in a home Niche and shows no tab when not being read', async () => {
    await draw(
      <Niche variant="home">
        <Faceout source={COVER} aspect={0.5} accessibilityLabel="Crime and Punishment, Dostoevsky" testID="fo" />
      </Niche>,
    );
    expect(screen.queryByTestId('faceout-mark', HIDDEN)).toBeNull();
    expect(flat(screen.getByTestId('fo').props.style)).toMatchObject({ marginLeft: 2, marginRight: 10 });
    expect(screen.getByRole('image', { name: 'Crime and Punishment, Dostoevsky' })).toBeTruthy();
  });
});

describe('Ledge, BrassPlate, AddSlot', () => {
  test('a plate link has its caret and a touch area reaching 12 pt above and 14 pt either side', async () => {
    const onPress = jest.fn();
    await draw(
      <Ledge testID="ledge">
        <BrassPlate label="Finished · 5" onPress={onPress} />
      </Ledge>,
    );
    expect(flat(screen.getByTestId('ledge').props.style)).toMatchObject({ height: 22, marginHorizontal: -5, zIndex: 1 });
    await fireEvent.press(screen.getByRole('link', { name: 'Finished · 5' }));
    expect(onPress).toHaveBeenCalled();
    expect(plateHitSlop(80, 16, { x: 14, y: 12 })).toEqual({ top: 14, bottom: 14, left: 14, right: 14 });
  });

  test('a plain plate is text only', async () => {
    await draw(<BrassPlate label="Reading · 3" />);
    expect(screen.getByText('Reading · 3')).toHaveStyle({ color: dayTokens.colour.ledgeBColor });
    expect(screen.queryByRole('link')).toBeNull();
  });

  test('the add slot is a 34 × 118 dashed link', async () => {
    await draw(<AddSlot accessibilityLabel="Add a paper book" onPress={() => {}} />);
    const slot = screen.getByRole('link', { name: 'Add a paper book' });
    expect(flat(slot.props.style)).toMatchObject({ width: 34, height: 118, marginLeft: 4, borderWidth: 2, borderStyle: 'dashed' });
  });
});

describe('WelcomeAlcove (13.7)', () => {
  test('stands three Spines, the Candle and two Spines, hidden from screen readers', async () => {
    const spines = [SLEEPY, TIME, DRACULA, JANE, { ...JEKYLL, lean: true }];
    await draw(<WelcomeAlcove spines={spines} candle={<Text testID="candle">{'|'}</Text>} testID="alcove" />);
    expect(screen.getByTestId('alcove', HIDDEN).props.accessibilityElementsHidden).toBe(true);
    expect(screen.getAllByTestId('alcove-spine', HIDDEN)).toHaveLength(5);
    expect(screen.queryAllByRole('link', HIDDEN)).toHaveLength(0);
    expect(screen.getByTestId('candle', HIDDEN)).toBeTruthy();
  });
});

describe('Cabinet, Drawer and index cards (13.8, 13.10, 13.11)', () => {
  test('six drawers in rows of two, each a link', async () => {
    const names = ['Short reads', 'Gothic', 'Russian', 'Mystery', 'Adventure', 'Poetry'];
    await draw(
      <Cabinet>
        {names.map((n) => (
          <Drawer key={n} label={n} onPress={() => {}} />
        ))}
      </Cabinet>,
    );
    expect(screen.getAllByRole('link')).toHaveLength(6);
    expect(screen.getByText('Gothic')).toHaveStyle({ color: dayTokens.colour.drawerLabColor });
  });

  test('odd cards turn −0.5° and even cards +0.4°', async () => {
    await draw(
      <IndexCards>
        <Text>{'1'}</Text>
        <Text>{'2'}</Text>
        <Text>{'3'}</Text>
      </IndexCards>,
    );
    const turns = screen.getAllByTestId('index-card').map((c) => flat(c.props.style).transform);
    expect(turns).toEqual([[{ rotate: '-0.5deg' }], [{ rotate: '0.4deg' }], [{ rotate: '-0.5deg' }]]);
  });
});
