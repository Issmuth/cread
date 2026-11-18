/**
 * Screen frame metrics (Requirement 19). Pure: no React or React Native import.
 *
 * The Prototype's `.screen` scrolls inside a fixed `.phone` with these paddings (app.css):
 * `.screen` 58 / 20 / 112, `.screen.chat` bottom 104, `.ob` 54 / 24 / 26, `.rm` 54 / 20 / 22,
 * `.cp` 54 / 20 / 24 and `.reader` 0. On a phone the content also has to clear the system bars, and
 * never scrolls under the status bar or the navigation bar: the scroll area (`area`) runs from the
 * top Safe_Area_Inset to the bottom one, and the paddings are measured inside it:
 * - top: the content starts where the larger of the top inset and the Prototype's top padding puts it
 *   (19.7), so the padding inside the area is that less the inset;
 * - bottom without a floating bar: the larger of the bottom inset and the Prototype's bottom padding
 *   (19.8), less the inset;
 * - bottom with the Tab_Bar or the composer: the bar floats 14 pt above the navigation bar, and the
 *   content ends the Prototype's gap above it, 32 pt (112 - 14 - 66) or 24 pt (104 - 14 - 66) (19.4).
 * The Reader_Screen turns pages and the Aids_Screen is a fixed preview, so neither scrolls nor shows
 * the Status_Fade (19.2, 19.3).
 */
import type { Tokens } from '@/theme/tokens';

/** One of the Prototype's `.screen` variants. */
export type FrameLayout =
  /** `.screen` without a floating bar. */
  | 'screen'
  /** `.screen` with the Tab_Bar (`<nav class="tabs">`). */
  | 'tabs'
  /** `.screen.chat` with the Swap_Chat_Screen's message composer. */
  | 'chat'
  /** `.screen.ob`, the Onboarding_Layout_Screens (also the Lapsed_Screen and Chapter_Done_Screen). */
  | 'onboarding'
  /** `.screen.rm`, the Reader_Menu_Screen. */
  | 'readerMenu'
  /** `.screen.cp`, the Checkpoint_Screen. */
  | 'checkpoint'
  /** `.screen.reader`, the Reader_Screen: padding 0, no scroll. */
  | 'reader'
  /** `.aids-wrap` over the aids panel, the Aids_Screen: no scroll. */
  | 'aids';

/** The floating bar drawn at the foot of the frame (`.tabs` or `.composer`). */
export type FloatingBarKind = 'tabs' | 'composer';

export interface FrameInsets {
  readonly top: number;
  readonly bottom: number;
}

export interface FramePadding {
  readonly top: number;
  readonly bottom: number;
  readonly horizontal: number;
}

export interface FrameMetrics {
  /** The scroll area's distance from the screen's top and bottom edges: clear of the system bars. */
  readonly area: FrameInsets;
  /** Whether the content sits in a full-height vertical scroll area (19.3). */
  readonly scrolls: boolean;
  /** Whether the Status_Fade is drawn (19.2). */
  readonly statusFade: boolean;
  readonly padding: FramePadding;
}

type Sizes = Tokens['size'];

/** `.tabs` / `.composer` geometry: 12 pt in from each side, 66 pt tall, bottom edge at max(14, inset) (19.9). */
export interface FloatingBarPlacement {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly height: number;
}

/** A floating bar's place on the screen: 14 pt above the navigation bar (19.9). */
export function floatingBarPlacement(kind: FloatingBarKind, size: Sizes, insetBottom: number): FloatingBarPlacement {
  if (kind === 'tabs') {
    return {
      left: size.tabsLeft,
      right: size.tabsRight,
      bottom: insetBottom + size.tabsBottom,
      height: size.tabsHeight,
    };
  }
  return {
    left: size.composerLeft,
    right: size.composerRight,
    bottom: insetBottom + size.composerBottom,
    height: size.composerHeight,
  };
}

/** The Prototype's space between the last content and the bar's top edge: 32 pt for `.tabs`, 24 pt for `.composer`. */
export function gapAboveBar(kind: FloatingBarKind, size: Sizes): number {
  return kind === 'tabs'
    ? size.screenPaddingBottom - size.tabsBottom - size.tabsHeight
    : size.screenChatPaddingBottom - size.composerBottom - size.composerHeight;
}

/** Bottom padding inside the area that ends the scroll range the bar's gap above its top edge (19.4). */
function aboveBar(kind: FloatingBarKind, size: Sizes): number {
  const bar = floatingBarPlacement(kind, size, 0);
  return bar.bottom + bar.height + gapAboveBar(kind, size);
}

/** The Prototype padding (top, bottom, horizontal) of each layout at 1 CSS px = 1 pt. */
function prototypePadding(layout: FrameLayout, size: Sizes): FramePadding {
  switch (layout) {
    case 'onboarding':
      return { top: size.obPaddingTop, bottom: size.obPaddingBottom, horizontal: size.obPaddingHorizontal };
    case 'readerMenu':
      return { top: size.rmPaddingTop, bottom: size.rmPaddingBottom, horizontal: size.rmPaddingHorizontal };
    case 'checkpoint':
      return { top: size.cpPaddingTop, bottom: size.cpPaddingBottom, horizontal: size.cpPaddingHorizontal };
    case 'chat':
      return {
        top: size.screenPaddingTop,
        bottom: size.screenChatPaddingBottom,
        horizontal: size.screenPaddingHorizontal,
      };
    case 'reader':
    case 'aids':
      return { top: size.readerPadding, bottom: size.readerPadding, horizontal: size.readerPadding };
    case 'screen':
    case 'tabs':
      return { top: size.screenPaddingTop, bottom: size.screenPaddingBottom, horizontal: size.screenPaddingHorizontal };
  }
}

export function frameMetrics(layout: FrameLayout, size: Sizes, insets: FrameInsets): FrameMetrics {
  const base = prototypePadding(layout, size);
  if (layout === 'reader' || layout === 'aids') {
    return { area: { top: 0, bottom: 0 }, scrolls: false, statusFade: false, padding: base };
  }
  const bottom =
    layout === 'tabs'
      ? aboveBar('tabs', size)
      : layout === 'chat'
        ? aboveBar('composer', size)
        : Math.max(insets.bottom, base.bottom) - insets.bottom;
  return {
    area: { top: insets.top, bottom: insets.bottom },
    scrolls: true,
    statusFade: true,
    padding: { top: Math.max(insets.top, base.top) - insets.top, bottom, horizontal: base.horizontal },
  };
}

/** The Status_Fade is as tall as the larger of 48 pt (`.status { height: 48px }`) and the top inset (19.2). */
export function statusFadeHeight(size: Sizes, insetTop: number): number {
  return Math.max(size.statusHeight, insetTop);
}
