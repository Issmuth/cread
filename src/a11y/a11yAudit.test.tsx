/**
 * The accessibility audit (Requirements 72.1, 72.2, 72.4, 73.2): every one of the 52 screens, in the
 * state the Screen_Gallery opens it in, has each pressable element named and given a role, each
 * switch its checked state, and every text scaled with the system text size up to the token cap.
 */
// A screen loads first, so the screens take jest.setup.ts's Reanimated stand-in.
import '@/screens/today/TodayScreen';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import type { ComponentType } from 'react';

import { galleryParams } from '@/gallery/galleryEntries';
import { SCREEN_IDS, SCREENS, type ScreenId } from '@/navigation';
import { installTestRepositories, testQueryClient } from '@/query/testing';
import { useAccessStore } from '@/state/access';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';
import type { ThemeName } from '@/theme/types';

jest.setTimeout(600_000);

function routeFile(id: ScreenId): string {
  const place = SCREENS[id].place;
  if (place === 'onboarding') return `(onboarding)/${id}`;
  if (place === 'full') return `(full)/${id}`;
  return `(tabs)/(${place})/${id}`;
}

// the real route files, so the audit covers what the app shows
// eslint-disable-next-line @typescript-eslint/no-require-imports
const load = (id: ScreenId): ComponentType => require(`@/app/${routeFile(id)}`).default;

let client = testQueryClient();

function RootLayout() {
  return (
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const tree: Record<string, ComponentType> = { _layout: RootLayout };
for (const id of SCREEN_IDS) tree[id] = load(id);

async function settle(times = 6) {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(50);
    });
  }
}

type Node = ReturnType<typeof screen.container.queryAll>[number];

/** The text a screen reader reads for an element that sets no label: its text children joined. */
function textOf(node: Node): string {
  const own = node.type === 'Text' ? [node] : [];
  return [...own, ...node.queryAll((n) => n.type === 'Text')]
    .flatMap((n) => n.children.filter((c): c is string => typeof c === 'string'))
    .join('')
    .trim();
}

function insideText(node: Node): boolean {
  for (let p = node.parent; p !== null; p = p.parent) if (p.type === 'Text') return true;
  return false;
}

/** Hidden from screen readers: itself or a layer above it is left out of the accessibility tree. */
function hidden(node: Node): boolean {
  for (let p: Node | null = node; p !== null; p = p.parent) {
    if (p.props.accessible === false && p === node) return true;
    if (p.props.accessibilityElementsHidden === true || p.props['aria-hidden'] === true) return true;
    if (p.props.importantForAccessibility === 'no-hide-descendants' || (p === node && p.props.importantForAccessibility === 'no')) return true;
  }
  return false;
}

/** Inside an element a screen reader reads as one, which names it (a labelled button or card). */
function insideLabelled(node: Node): boolean {
  for (let p = node.parent; p !== null; p = p.parent) if (p.props.accessible === true && typeof p.props.accessibilityLabel === 'string') return true;
  return false;
}

function describeNode(node: Node): string {
  return String(node.props.testID ?? node.props.accessibilityLabel ?? (textOf(node).slice(0, 40) || node.type));
}

const SWITCH_ROLES = new Set(['switch', 'checkbox', 'radio']);

async function audit(id: ScreenId, theme: ThemeName): Promise<string[]> {
  client = testQueryClient();
  const repos = await installTestRepositories();
  useThemeStore.getState().update({ name: theme });
  useAccessStore.getState().update({ reduceMotion: true });
  useSessionStore.getState().update({ signedIn: true, onboardingDone: true, email: 'corvid@mail.example' });
  const params = await galleryParams(id, repos);
  const query = params === undefined ? '' : `?${new URLSearchParams(params).toString()}`;
  const view = await renderRouter(tree, { initialUrl: `/${id}${query}` });
  await settle();
  const problems: string[] = [];
  const pressables = screen.container.queryAll((n) => typeof n.props.onClick === 'function' && n.props.accessible !== false);
  // the audit sees the controls (a screen with none would mean it looked at nothing)
  if (pressables.length === 0) problems.push(`${id}: no controls found`);
  for (const node of pressables) {
    if (node.props.accessibilityElementsHidden === true || node.props.importantForAccessibility === 'no-hide-descendants') continue;
    const role = node.props.accessibilityRole ?? node.props.role;
    const name = node.props.accessibilityLabel ?? node.props['aria-label'] ?? textOf(node);
    if (role === undefined) problems.push(`${id}: no role on ${describeNode(node)}`);
    if (name === '') problems.push(`${id}: no name on ${describeNode(node)} (${String(role)})`);
    if (SWITCH_ROLES.has(role) && node.props.accessibilityState?.checked === undefined) {
      problems.push(`${id}: no checked state on ${describeNode(node)}`);
    }
  }
  // a Text inside a Text is a span of it, scaled by the outer one's cap
  const texts = screen.container.queryAll((n) => n.type === 'Text' && !insideText(n));
  for (const node of texts) {
    if (node.props.maxFontSizeMultiplier === undefined && node.props.allowFontScaling !== false && textOf(node) !== '') {
      problems.push(`${id}: text without the font scale cap "${textOf(node).slice(0, 30)}"`);
    }
  }
  // 72.4: an image says what it shows, or is hidden as decoration
  const images = screen.container.queryAll((n) => n.type === 'Image');
  for (const node of images) {
    const label = node.props.accessibilityLabel ?? node.props.alt;
    if (typeof label === 'string' && label !== '') continue;
    if (!hidden(node) && !insideLabelled(node)) problems.push(`${id}: image neither labelled nor hidden ${describeNode(node)}`);
  }
  view.unmount();
  return [...new Set(problems)];
}

it.each<ThemeName>(['day', 'spooky'])('names every control, gives it a role and state, hides decoration and caps text scaling on all 52 screens (%s)', async (theme) => {
  const problems: string[] = [];
  for (const id of SCREEN_IDS) problems.push(...(await audit(id, theme)).map((p) => `${theme} ${p}`));
  expect(problems).toEqual([]);
});
