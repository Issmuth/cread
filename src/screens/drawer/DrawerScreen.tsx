/**
 * Drawer_Screen (17, `#drawer`, Requirement 33): a catalogue drawer (`?drawer=<id>`, Short reads when
 * none is named) or a search of the catalogue (`?q=<query>`, 31.8). The heading names the drawer, or
 * the query in curly quotes; the lead is the Short reads line or "{n} cards match. Shortest first.";
 * the index cards come shortest first from the Repository_Layer, in the theme's Content_Variant.
 */
import { useLocalSearchParams } from 'expo-router';

import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { IndexCards } from '@/components/shelf';
import { EmptyNote } from '@/components/states';
import { useCopy } from '@/copy';
import type { DrawerId, IndexCard } from '@/domain';
import { useCatalogueSearch, useDrawer } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { ADD_DRAWER, DRAWER_NAME, isDrawerId } from '../library/parts/drawers';
import { Nav2 } from '../library/parts/Nav2';

import { DrawerCard } from './DrawerCard';

export function DrawerScreen() {
  const params = useLocalSearchParams<{ drawer?: string; q?: string }>();
  const q = params.q?.trim() ?? '';
  const drawer: DrawerId = isDrawerId(params.drawer) ? params.drawer : ADD_DRAWER;
  return (
    <CreadScreen testID="screen-drawer" layout="tabs" spooky="drawer" bar={<RouteTabBar current="library" />}>
      {q !== '' ? <SearchDrawer q={q} /> : <CatalogueDrawer drawer={drawer} />}
    </CreadScreen>
  );
}

function CatalogueDrawer({ drawer }: { readonly drawer: DrawerId }) {
  const t = useCopy();
  const cards = useDrawer(drawer, useContentVariant());
  const name = t(DRAWER_NAME[drawer]);
  return (
    <>
      <Nav2 screen="drawer" title={name} />
      {/* The Prototype words the lead of Short reads only (index.html:502). */}
      {drawer === 'short' ? <Lead text={t('drawer.shortReadsLead')} /> : null}
      <Cards query={cards} drawer={name} />
    </>
  );
}

function SearchDrawer({ q }: { readonly q: string }) {
  const t = useCopy();
  const lead = useTokens().text.lead2;
  const cards = useCatalogueSearch(q);
  const title = t('drawer.searchTitle', { q });
  return (
    <>
      <Nav2 screen="drawer" title={title} />
      <QuerySection query={cards} placeholderHeight={lead.lineHeight ?? lead.fontSize}>
        {(list) => <Lead text={list.length === 1 ? t('drawer.searchLeadOne') : t('drawer.searchLead', { n: list.length })} />}
      </QuerySection>
      <Cards query={cards} drawer={title} />
    </>
  );
}

function Lead({ text }: { readonly text: string }) {
  const s = useTokens().size;
  return (
    <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="drawer-lead">
      {text}
    </ThemedText>
  );
}

/** About the height of one index card, for the loading placeholder of the stack (74.8). */
const CARD_PLACEHOLDER = 160;

function Cards({ query, drawer }: { readonly query: ReturnType<typeof useDrawer>; readonly drawer: string }) {
  const t = useCopy();
  return (
    <QuerySection query={query} placeholderHeight={CARD_PLACEHOLDER}>
      {(list: IndexCard[]) =>
        // a drawer with no cards says so rather than leaving the screen blank (UI review)
        list.length === 0 ? (
          <EmptyNote icon="books" title={t('drawer.emptyTitle')} text={t('drawer.empty')} testID="drawer-empty" />
        ) : (
          <IndexCards testID="drawer-cards">
            {list.map((card) => (
              <DrawerCard key={`${card.title}|${card.author}`} card={card} drawer={drawer} />
            ))}
          </IndexCards>
        )
      }
    </QuerySection>
  );
}
