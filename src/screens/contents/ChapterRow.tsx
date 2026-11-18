/**
 * One `.chap` row of the Contents_Screen (app.css:940-951; 40.2 to 40.4): the status mark (`.st.ok`
 * check, `.st.at` book-open, or the empty ring), the bold title and its `small` line, and either the
 * avatars of the friends there (`.who`) or a caret. The current chapter's title is `ember-ink`.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, type AvatarPicture } from '@/components/cards';
import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `.chap { grid-template-columns: 28px 1fr auto }`. */
const MARK_COLUMN = 28;
/** `.chap b`: the bold weight. */
const BOLD = 700;

export type ChapterMark = 'ok' | 'at' | 'none';

export interface ChapterRowProps {
  readonly mark: ChapterMark;
  readonly title: string;
  readonly detail: string;
  readonly who?: readonly { readonly key: string; readonly picture: AvatarPicture }[];
  readonly caret?: boolean;
  readonly divider: boolean;
  readonly onPress: () => void;
}

export const ChapterRow = memo(function ChapterRow({ mark, title, detail, who = [], caret = false, divider, onPress }: ChapterRowProps) {
  const { size, colour, shadow, text } = useTokens();
  const st =
    mark === 'ok'
      ? { backgroundColor: colour.stOkBackground, boxShadow: shadow.stOk }
      : mark === 'at'
        ? { backgroundColor: colour.stAtBackground, boxShadow: shadow.stAt }
        : { boxShadow: shadow.st };
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      style={[
        styles.chap,
        { gap: size.chapGap, minHeight: size.chapMinHeight },
        divider && { borderTopWidth: size.chapNextChapBorderTopWidth, borderTopColor: colour.chapNextChapBorderTopColor },
      ]}
    >
      <View style={{ width: MARK_COLUMN }}>
        <ShadowView style={[styles.st, { width: size.stWidth, height: size.stHeight, borderRadius: size.stWidth / 2 }, st]}>
          {mark === 'ok' ? <Icon name="check" size={text.st.fontSize} colour="stOkColor" /> : null}
          {mark === 'at' ? <Icon name="book-open" size={text.st.fontSize} colour="stAtColor" /> : null}
        </ShadowView>
      </View>
      <View style={styles.text}>
        <ThemedText
          textStyle="chap"
          colour={mark === 'at' ? 'chapAtBColor' : 'ink'}
          style={{ fontFamily: resolveFont(text.chap.family, BOLD) }}
        >
          {title}
        </ThemedText>
        <ThemedText textStyle="chapSmall" colour="chapSmallColor" style={{ marginTop: size.chapSmallMarginTop }}>
          {detail}
        </ThemedText>
      </View>
      {who.length > 0 ? (
        <View style={[styles.who, { gap: size.whoGap }]}>
          {who.map((w) => (
            <Avatar key={w.key} picture={w.picture} size={size.whoAvWidth} textStyle="whoAv" />
          ))}
        </View>
      ) : null}
      {caret ? <Icon name="caret-right" size={size.rowIconFontSize} colour="rowIconColor" /> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .chap { display: grid; grid-template-columns: 28px 1fr auto; align-items: center }
  chap: { flexDirection: 'row', alignItems: 'center' },
  // .st { display: grid; place-items: center }
  st: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  who: { flexDirection: 'row', alignItems: 'center' },
});
