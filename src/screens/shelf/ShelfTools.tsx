/**
 * `.shelf-tools` (index.html:485-488, app.css:556-559): the Spines / Covers segmented control beside
 * the sort button. The sort button shows the order's name and cycles Newest, Author, Title (32.6);
 * its label names the order (32.8). It scales to 0.96 while pressed.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Segmented, type SegmentOption } from '@/components/controls';
import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { usePressFeedback, usePressScale } from '@/components/controls/usePressFeedback';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { SHELF_SORTS, type ShelfSort, type ShelfView } from '@/engines/shelfLayout';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `SORTS` in app.js: each order's button name and its words in the note and label. */
export const SORT_NAME = { newest: 'shelf.sortNewest', author: 'shelf.sortAuthor', title: 'shelf.sortTitle' } as const;
export const SORT_ORDER = { newest: 'shelf.orderNewest', author: 'shelf.orderAuthor', title: 'shelf.orderTitle' } as const;

/** The order after `sort`: `shelfBy = (shelfBy + 1) % SORTS.length`. */
export const nextSort = (sort: ShelfSort): ShelfSort => SHELF_SORTS[(SHELF_SORTS.indexOf(sort) + 1) % SHELF_SORTS.length];

export interface ShelfToolsProps {
  readonly view: ShelfView;
  readonly sort: ShelfSort;
  readonly onView: (view: ShelfView) => void;
  readonly onSort: (sort: ShelfSort) => void;
}

export const ShelfTools = memo(function ShelfTools({ view, sort, onView, onSort }: ShelfToolsProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const { progress, onPressIn, onPressOut } = usePressFeedback();
  const scale = usePressScale(progress, s.sortbtnActiveScale);
  const options: readonly SegmentOption<ShelfView>[] = [
    { value: 'spines', label: t('shelf.viewSpines') },
    { value: 'covers', label: t('shelf.viewCovers') },
  ];
  return (
    <View style={[styles.tools, { gap: s.shelfToolsGap, marginBottom: s.shelfToolsMarginBottom }]}>
      <Segmented
        options={options}
        value={view}
        onChange={onView}
        accessibilityLabel={t('shelf.viewLabel')}
        style={styles.seg}
        testID="shelf-view"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('shelf.sortLabel', { order: t(SORT_ORDER[sort]) })}
        onPress={() => onSort(nextSort(sort))}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        testID="shelf-sort"
      >
        <AnimatedShadowView
          style={[
            styles.sort,
            {
              gap: s.sortbtnGap,
              minWidth: s.sortbtnMinWidth,
              height: s.sortbtnHeight,
              paddingHorizontal: s.sortbtnPaddingHorizontal,
              borderRadius: s.sortbtnBorderRadius,
              backgroundColor: tokens.colour.sortbtnBackground,
              boxShadow: [...tokens.shadow.sortbtn],
            },
            scale,
          ]}
        >
          <Icon name="arrows-down-up" size={s.sortbtnIconFontSize} colour="sortbtnIconColor" />
          <ThemedText textStyle="sortbtn" colour="sortbtnColor" numberOfLines={1}>
            {t(SORT_NAME[sort])}
          </ThemedText>
        </AnimatedShadowView>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  // display: grid; grid-template-columns: 1fr auto
  tools: { flexDirection: 'row', alignItems: 'stretch' },
  seg: { flex: 1 },
  // .sortbtn { display: flex; align-items: center }
  sort: { flexDirection: 'row', alignItems: 'center' },
});
