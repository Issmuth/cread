/**
 * One Book_Search result (`.press.rows.srch .row`, index.html:631; 39.5, 39.8): the Canonical_Page in
 * a `.rowic.pgn` tile, the snippet in book type with the match highlighted (`.srch mark`) and the
 * part and chapter under it, and the caret; a press opens the Reader_Screen at the occurrence.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { SearchHit } from '@/engines/bookSearch';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface SearchHitRowProps {
  readonly hit: SearchHit;
  readonly divider: boolean;
  readonly onPress: () => void;
}

export const SearchHitRow = memo(function SearchHitRow({ hit, divider, onPress }: SearchHitRowProps) {
  const t = useCopy();
  const { size, colour, shadow } = useTokens();
  const { snippet, place } = hit;
  const ellipsis = t('bookSearch.ellipsis');
  const part = place.partNo;
  const chapter = place.chapterNo;
  const where =
    part !== null && chapter !== null
      ? t('bookSearch.partChapter', { part, chapter })
      : chapter !== null
        ? t('bookSearch.chapter', { chapter })
        : part !== null
          ? t('bookSearch.part', { part })
          : '';
  const before = (snippet.clippedStart ? ellipsis : '') + snippet.before;
  const after = snippet.after + (snippet.clippedEnd ? ellipsis : '');
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={[
        styles.row,
        { gap: size.rowGap, minHeight: size.rowMinHeight, paddingVertical: size.rowPaddingVertical },
        divider && { borderTopWidth: size.rowNextRowBorderTopWidth, borderTopColor: colour.rowNextRowBorderTopColor },
      ]}
    >
      <ShadowView
        style={[
          styles.tile,
          {
            width: size.rowicWidth,
            height: size.rowicHeight,
            borderRadius: size.rowicBorderRadius,
            backgroundColor: colour.rowicBackground,
            boxShadow: shadow.rowic,
          },
        ]}
      >
        <ThemedText textStyle="pgn" colour="rowicColor">
          {String(hit.page)}
        </ThemedText>
      </ShadowView>
      <View style={styles.text}>
        <ThemedText textStyle="srchP">
          {before}
          <ThemedText
            textStyle="srchP"
            style={{
              backgroundColor: colour.srchMarkBackground,
              borderRadius: size.srchMarkBorderRadius,
            }}
          >
            {snippet.match}
          </ThemedText>
          {after}
        </ThemedText>
        {where !== '' ? (
          <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: size.rowSmallMarginTop }}>
            {where}
          </ThemedText>
        ) : null}
      </View>
      <Icon name="caret-right" size={size.rowIconFontSize} colour="rowIconColor" />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
});
