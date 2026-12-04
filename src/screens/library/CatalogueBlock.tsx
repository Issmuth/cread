/**
 * The Library_Screen's Explore tab (index.html:439, 463-473, Requirements 31.3, 31.8, 31.9): every
 * book Cread has. The search of the whole catalogue, the "All books" button (the whole catalogue on the
 * Shelf_Screen, in covers; user 4 Dec: prominent, under the search), Cread's featured shelf, then the
 * "Catalogue" heading with "6 drawers" and the cabinet of the six drawers, named by day or after dark. A non-empty search opens the Drawer_Screen on what was typed; a
 * drawer opens its Drawer_Screen.
 */
import { memo, useState } from 'react';
import { View } from 'react-native';

import { BlockHead, Button, SearchField } from '@/components/controls';
import { Cabinet, Drawer } from '@/components/shelf';
import { useCopy } from '@/copy';
import { DRAWER_IDS } from '@/domain';
import { useOpen } from '@/navigation';
import { useTokens } from '@/theme/ThemeProvider';

import { FeaturedBookcase } from './FeaturedBookcase';
import { DRAWER_NAME } from './parts/drawers';

export const CatalogueBlock = memo(function CatalogueBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const [query, setQuery] = useState('');
  const search = () => {
    const q = query.trim();
    if (q !== '') open('drawer', { q });
  };
  return (
    <View testID="library-catalogue">
      <SearchField
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={search}
        placeholder={t('library.searchPlaceholder')}
        accessibilityLabel={t('library.searchLabel')}
        testID="library-search"
      />
      <Button
        variant="coal"
        icon="books"
        label={t('library.allBooks')}
        onPress={() => open('shelf', { shelf: 'catalogue' })}
        style={{ marginBottom: s.blockMarginTop }}
        testID="library-all-books"
      />
      <FeaturedBookcase />
      <BlockHead
        title={t('library.catalogue')}
        note={t('library.drawerCount', { n: DRAWER_IDS.length })}
        style={{ marginTop: s.blockMarginTop }}
      />
      <Cabinet>
        {DRAWER_IDS.map((id) => (
          <Drawer key={id} label={t(DRAWER_NAME[id])} onPress={() => open('drawer', { drawer: id })} testID={`drawer-${id}`} />
        ))}
      </Cabinet>
    </View>
  );
});
