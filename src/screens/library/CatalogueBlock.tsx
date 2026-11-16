/**
 * The Library_Screen's "Catalogue" block (index.html:463-473, Requirement 31.3): the heading with
 * "6 drawers" and the cabinet of the six drawers, named by day or after dark. A drawer opens its
 * Drawer_Screen (31.9).
 */
import { memo } from 'react';
import { View } from 'react-native';

import { BlockHead } from '@/components/controls';
import { Cabinet, Drawer } from '@/components/shelf';
import { useCopy } from '@/copy';
import { DRAWER_IDS } from '@/domain';
import { useOpen } from '@/navigation';
import { useTokens } from '@/theme/ThemeProvider';

import { DRAWER_NAME } from './parts/drawers';

export const CatalogueBlock = memo(function CatalogueBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="library-catalogue">
      <BlockHead title={t('library.catalogue')} note={t('library.drawerCount', { n: DRAWER_IDS.length })} />
      <Cabinet>
        {DRAWER_IDS.map((id) => (
          <Drawer key={id} label={t(DRAWER_NAME[id])} onPress={() => open('drawer', { drawer: id })} testID={`drawer-${id}`} />
        ))}
      </Cabinet>
    </View>
  );
});
