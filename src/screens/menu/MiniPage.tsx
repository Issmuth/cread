/**
 * The zoomed-out pages of the Reader_Menu_Screen (`.pages`, `.mini`, app.css:925-929; 39.1, 39.2):
 * the current Screen_Page from its first character in 11 pt book type on paper, clipped at the
 * page's foot, with "Page {p} of {P}" and the percentage over a fade; a press goes back to the page.
 * The pages either side are blank paper at half opacity, hidden from screen readers.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import { backgroundStyle } from '@/components/controls';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { PaperTile } from '../reading/PaperTile';

/** `.mini.side { opacity: .5 }`. */
const SIDE_OPACITY = 0.5;
/** `.mini p+p { text-indent: 1.4em }`. */
const MINI_INDENT_EM = 1.4;

export interface MiniPageProps {
  readonly paragraphs: readonly string[];
  readonly page: number;
  readonly pages: number;
  readonly percent: number;
  readonly onPress: () => void;
}

export const MiniPage = memo(function MiniPage({ paragraphs, page, pages, percent, onPress }: MiniPageProps) {
  const t = useCopy();
  const { size, colour, shadow, gradient, text } = useTokens();
  const box = {
    width: size.miniWidth,
    height: size.miniHeight,
    borderRadius: size.miniBorderRadius,
    boxShadow: shadow.mini,
  };
  const side = (
    <View {...HIDDEN_FROM_SCREEN_READERS} style={[styles.mini, box, { opacity: SIDE_OPACITY }]}>
      <PaperTile colour={colour.miniBackground} texture />
    </View>
  );
  const indent = MINI_INDENT_EM * text.mini.fontSize;
  return (
    <View style={[styles.pages, { gap: size.pagesGap, marginTop: size.pagesMarginTop, marginHorizontal: size.pagesMarginHorizontal }]}>
      {side}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('readerMenu.backToPage')}
        onPress={onPress}
        style={({ pressed }) => [
          styles.mini,
          box,
          { paddingTop: size.miniPaddingTop, paddingHorizontal: size.miniPaddingHorizontal },
          pressed && { transform: [{ scale: size.aMiniActiveScale }] },
        ]}
      >
        <PaperTile colour={colour.miniBackground} texture />
        {paragraphs.map((p, i) => (
          <ThemedText key={i} textStyle="mini" colour="miniColor" allowFontScaling={false}>
            {i > 0 ? <View style={{ width: indent, height: 1 }} /> : null}
            {p}
          </ThemedText>
        ))}
        <View
          style={[
            styles.mf,
            {
              paddingTop: size.miniMfPaddingTop,
              paddingBottom: size.miniMfPaddingBottom,
              paddingHorizontal: size.miniMfPaddingHorizontal,
            },
            backgroundStyle(gradient.miniMf),
          ]}
        >
          <ThemedText textStyle="miniMf" colour="miniMfColor">
            {t('readerMenu.pageOf', { p: page, P: pages })}
          </ThemedText>
          <ThemedText textStyle="miniMf" colour="miniMfColor">
            {t('reader.percent', { p: percent })}
          </ThemedText>
        </View>
      </Pressable>
      {side}
    </View>
  );
});

const styles = StyleSheet.create({
  // .pages { display: flex; justify-content: center; overflow: hidden }
  pages: { flexDirection: 'row', justifyContent: 'center', overflow: 'hidden' },
  // .mini { flex: none; position: relative; overflow: hidden }
  mini: { flexGrow: 0, flexShrink: 0, overflow: 'hidden' },
  // .mini .mf { position: absolute; inset: auto 0 0 0; display: flex; justify-content: space-between }
  mf: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'space-between' },
});
