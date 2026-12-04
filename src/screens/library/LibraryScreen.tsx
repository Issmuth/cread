/**
 * Library_Screen (15, `#library`, Requirement 31), over the Tab_Bar: the title and two tabs, so it is
 * plain which books are the User's and which are Cread's (UI review, screen 15).
 * - My shelf: the bookcase of Reading, Finished and Up next, and the paper bookcase (mounted just
 *   after the rest, `Deferred`).
 * - Explore: the catalogue search and cabinet (`CatalogueBlock`).
 * The screen opens on My shelf (on Explore with `tab=explore`) and keeps the chosen tab while it stays in the Navigation_History.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { Segmented, type SegmentOption } from '@/components/controls';
import { CreadScreen, Deferred } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { CatalogueBlock } from './CatalogueBlock';
import { LibraryBookcase } from './LibraryBookcase';
import { PaperBookcase } from './PaperBookcase';

type LibraryTab = 'mine' | 'explore';

export function LibraryScreen() {
  const t = useCopy();
  const s = useTokens().size;
  // `tab=explore` opens on the catalogue ("Browse the whole library")
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<LibraryTab>(params.tab === 'explore' ? 'explore' : 'mine');
  const tabs = useMemo<SegmentOption<LibraryTab>[]>(
    () => [
      { value: 'mine', label: t('library.tabMine') },
      { value: 'explore', label: t('library.tabExplore') },
    ],
    [t],
  );
  return (
    <CreadScreen refreshable testID="screen-library" layout="tabs" spooky="library" guide="library" bar={<RouteTabBar current="library" />}>
      <ThemedText
        textStyle="title"
        accessibilityRole="header"
        style={{ marginTop: s.titleMarginTop, marginBottom: s.titleMarginBottom }}
      >
        {t('library.title')}
      </ThemedText>
      <Segmented
        options={tabs}
        value={tab}
        onChange={setTab}
        accessibilityLabel={t('library.tabs')}
        // the gap the search field kept above the bookcase (.search margin-bottom)
        style={{ marginBottom: s.searchMarginBottom }}
        testID="library-tabs"
      />
      {tab === 'mine' ? (
        <>
          <LibraryBookcase onExplore={() => setTab('explore')} />
          {/* below the fold: mounted once the bookcase is on view */}
          <Deferred placeholderHeight={s.nicheShortHeight + s.nicheNextLedgeHeight}>
            <PaperBookcase />
          </Deferred>
        </>
      ) : (
        <CatalogueBlock />
      )}
    </CreadScreen>
  );
}
