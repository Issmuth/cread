/**
 * The route tree, the screen table and the Back target table (16.1, 16.2, 16.5, 16.6, 16.9).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { join, relative, sep } from 'path';

import { BACK_TARGET, backTargetOf } from './backTargets';
import { SCREEN_IDS, SCREENS, TAB_ROOT, tabOf, type ScreenId } from './screens';

const APP = join(__dirname, '..', 'app');
const FLOWS = join(__dirname, '..', '..', '..', 'design', 'flows.md');

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? filesUnder(full) : [relative(APP, full).split(sep).join('/')];
  });
}

function expectedRouteFile(id: ScreenId): string {
  const place = SCREENS[id].place;
  if (place === 'onboarding') return `(onboarding)/${id}.tsx`;
  if (place === 'full') return `(full)/${id}.tsx`;
  return `(tabs)/(${place})/${id}.tsx`;
}

describe('screen table', () => {
  it('lists the 52 Prototype screens in order', () => {
    expect(SCREEN_IDS).toHaveLength(52);
    expect(SCREEN_IDS.map((id) => SCREENS[id].number)).toEqual(Array.from({ length: 52 }, (_, i) => i + 1));
  });

  it('puts screens 01 to 09 in the onboarding group (16.2)', () => {
    const onboarding = SCREEN_IDS.filter((id) => SCREENS[id].place === 'onboarding');
    expect(onboarding).toEqual(['welcome', 'signup', 'login', 'card', 'goal', 'comfort', 'room', 'reminder', 'firstbook']);
  });

  it('marks the tab of exactly the 20 tab screens (16.5) and none on the other 32 (16.6)', () => {
    const byTab = (tab: string) => SCREEN_IDS.filter((id) => tabOf(id) === tab);
    expect(byTab('today')).toEqual(['today']);
    expect(byTab('library')).toEqual([
      'library',
      'shelf',
      'drawer',
      'book',
      'exchange',
      'theirshelf',
      'swapoffer',
      'swapdone',
    ]);
    expect(byTab('races')).toEqual(['race', 'raceend', 'league']);
    expect(byTab('club')).toEqual(['club', 'note', 'members', 'find', 'newclub', 'readalong', 'friend']);
    // Your card is the reader's own tab (UI review, 30 Nov)
    expect(byTab('reader')).toEqual(['profile']);
    expect(SCREEN_IDS.filter((id) => tabOf(id) === null)).toHaveLength(32);
  });

  it('roots each tab at its tab screen (16.7)', () => {
    for (const [tab, root] of Object.entries(TAB_ROOT)) expect(tabOf(root)).toBe(tab);
  });
});

describe('route tree', () => {
  const files = filesUnder(APP);

  it('has one route file per screen and no other screen route but the dev gallery, not-found and the two links', () => {
    const routes = files.filter((file) => !file.endsWith('_layout.tsx') && file !== 'index.tsx');
    // the emailed sign-in link and the invite link open the app at these (backend decisions I18, I56)
    const links = ['signed-in.tsx', 'invite/[code].tsx'];
    expect([...routes].sort()).toEqual([...SCREEN_IDS.map(expectedRouteFile), 'dev/gallery.tsx', '+not-found.tsx', ...links].sort());
  });

  it('has the root layout, the tabs layout and one stack layout per tab', () => {
    const layouts = files.filter((file) => file.endsWith('_layout.tsx')).sort();
    expect(layouts).toEqual([
      '(tabs)/(club)/_layout.tsx',
      '(tabs)/(library)/_layout.tsx',
      '(tabs)/(races)/_layout.tsx',
      '(tabs)/(reader)/_layout.tsx',
      '(tabs)/(today)/_layout.tsx',
      '(tabs)/_layout.tsx',
      '_layout.tsx',
    ]);
  });

  it('makes each route a one-line file rendering a component from src/screens/ (1.2)', () => {
    for (const id of SCREEN_IDS) {
      const source = readFileSync(join(APP, expectedRouteFile(id)), 'utf8').trim();
      expect(source.split('\n')).toHaveLength(1);
      expect(source).toMatch(new RegExp(`^export \\{ \\w+Screen as default \\} from '@/screens/${id}/\\w+Screen';$`));
    }
  });
});

describe('BACK_TARGET', () => {
  it('names only screens of the table', () => {
    for (const [from, to] of Object.entries(BACK_TARGET)) {
      expect(SCREEN_IDS).toContain(from);
      expect(SCREEN_IDS).toContain(to);
    }
  });

  it('has no target for the screens without a Back row', () => {
    const none = SCREEN_IDS.filter((id) => backTargetOf(id) === null);
    expect(none).toEqual([
      'welcome',
      'today',
      'lapsed',
      'library',
      'reader',
      'menu',
      'aids',
      'checkpoint',
      'done',
      'finished',
      'race',
      'club',
    ]);
  });

  // The Flow_Map is the read-only `design/` workspace folder next to the app.
  (existsSync(FLOWS) ? it : it.skip)('matches every "Back → #target" row of the Flow_Map (16.9)', () => {
    const rows: Record<string, string> = {};
    let screen: string | null = null;
    for (const line of readFileSync(FLOWS, 'utf8').split(/\r?\n/)) {
      const head = /^## \d+ .* `#(\w+)`$/.exec(line);
      if (head) screen = head[1];
      const back = /^- Back → #(\w+)$/.exec(line);
      if (back && screen !== null) rows[screen] = back[1];
    }
    expect(BACK_TARGET).toEqual(rows);
  });
});
