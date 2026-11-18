/**
 * Library_Screen (15, `#library`, Requirement 31): the title, the catalogue search, the bookcase of
 * Reading, Finished and Up next, the paper bookcase and the catalogue cabinet (mounted just after
 * the rest, `Deferred`), over the Tab_Bar.
 * A non-empty search opens the Drawer_Screen on what was typed (31.8, app.js:549-553).
 */
import { useState } from 'react';

import { SearchField } from '@/components/controls';
import { CreadScreen, Deferred } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { useCopy } from '@/copy';
import { useOpen } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { CatalogueBlock } from './CatalogueBlock';
import { LibraryBookcase } from './LibraryBookcase';
import { PaperBookcase } from './PaperBookcase';

export function LibraryScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const [query, setQuery] = useState('');
  const search = () => {
    const q = query.trim();
    if (q !== '') open('drawer', { q });
  };
  return (
    <CreadScreen testID="screen-library" layout="tabs" spooky="library" bar={<RouteTabBar current="library" />}>
      <ThemedText
        textStyle="title"
        accessibilityRole="header"
        style={{ marginTop: s.titleMarginTop, marginBottom: s.titleMarginBottom }}
      >
        {t('library.title')}
      </ThemedText>
      <SearchField
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={search}
        placeholder={t('library.searchPlaceholder')}
        accessibilityLabel={t('library.searchLabel')}
        testID="library-search"
      />
      <LibraryBookcase />
      {/* below the fold: mounted once the bookcase is on view */}
      <Deferred placeholderHeight={s.nicheShortHeight + s.nicheNextLedgeHeight}>
        <PaperBookcase />
        <CatalogueBlock />
      </Deferred>
    </CreadScreen>
  );
}
