/**
 * The Reader_Menu's actions and checkpoint link (`.rm-acts`, `.rm-next`, app.css:932-939; 39.1, 39.3):
 * - `MenuActions`: the four actions with their 26 pt icons, each scaled to 0.94 while pressed;
 * - `MenuNext`: "Checkpoint in {k} pages". The zoomed-out pages leave the foot too little room for
 *   it under the actions, so it stands under the top row; it is drawn at its text's height and keeps
 *   the 36 pt of `a.rm-next { min-height }` as touch area beyond it;
 * - `MenuGoTo`: "Page {n} of {pages} · Go to", under it in the same look, which opens the Go_To_Sheet
 *   (user review, 30 Nov).
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface MenuActionsProps {
  readonly notes: number;
  readonly words: number;
  readonly onContents: () => void;
  readonly onNotes: () => void;
  readonly onWords: () => void;
  readonly onHunt: () => void;
}

export const MenuActions = memo(function MenuActions(props: MenuActionsProps) {
  const t = useCopy();
  const { size } = useTokens();
  const acts: readonly { readonly icon: IconName; readonly label: string; readonly onPress: () => void }[] = [
    { icon: 'circles-four', label: t('readerMenu.contents'), onPress: props.onContents },
    { icon: 'chat-teardrop-text', label: t('readerMenu.notes', { n: props.notes }), onPress: props.onNotes },
    { icon: 'bookmark-simple', label: t('readerMenu.words', { n: props.words }), onPress: props.onWords },
    { icon: 'puzzle-piece', label: t('readerMenu.hunt'), onPress: props.onHunt },
  ];
  return (
    <View style={[styles.acts, { gap: size.rmActsGap, paddingTop: size.rmActsPaddingTop }]}>
      {acts.map((a) => (
        <Pressable
          key={a.icon}
          accessibilityRole="link"
          accessibilityLabel={a.label}
          onPress={a.onPress}
          style={({ pressed }) => [
            styles.act,
            {
              gap: size.rmActsAGap,
              paddingVertical: size.rmActsAPaddingVertical,
              borderRadius: size.rmActsABorderRadius,
            },
            pressed && { transform: [{ scale: size.rmActsAActiveScale }] },
          ]}
        >
          <Icon name={a.icon} size={size.rmActsIconFontSize} colour="rmActsIconColor" />
          <ThemedText textStyle="rmActsA" colour="rmActsAColor" numberOfLines={1}>
            {a.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
});

export const MenuNext = memo(function MenuNext({ pages, onPress }: { readonly pages: number; readonly onPress: () => void }) {
  const t = useCopy();
  const { size, text } = useTokens();
  const slop = Math.max(0, (size.aRmNextMinHeight - text.rmNext.fontSize) / 2);
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop }}
      style={[styles.next, { marginTop: size.rmNextMarginTop }]}
    >
      <ThemedText textStyle="rmNext" colour="rmNextColor">
        {t('readerMenu.nextLead')}
        <ThemedText textStyle="rmNextB" colour="rmNextBColor">
          {t('readerMenu.nextPages', { k: pages })}
        </ThemedText>
      </ThemedText>
    </Pressable>
  );
});

export const MenuGoTo = memo(function MenuGoTo(props: { readonly page: number; readonly pages: number; readonly onPress: () => void }) {
  const t = useCopy();
  const { size, text } = useTokens();
  const slop = Math.max(0, (size.aRmNextMinHeight - text.rmNext.fontSize) / 2);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('readerMenu.goToLabel', { n: props.page, pages: props.pages })}
      onPress={props.onPress}
      hitSlop={{ top: slop, bottom: slop }}
      style={[styles.next, { marginTop: size.rmNextMarginTop }]}
      testID="menu-goto"
    >
      <ThemedText textStyle="rmNext" colour="rmNextColor">
        {t('readerMenu.goToLead', { n: props.page, pages: props.pages })}
        <ThemedText textStyle="rmNextB" colour="rmNextBColor">
          {t('readerMenu.goTo')}
        </ThemedText>
      </ThemedText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .rm-acts { display: grid; grid-template-columns: repeat(4, 1fr) }
  acts: { flexDirection: 'row' },
  // .rm-acts a { display: grid; justify-items: center }
  act: { flex: 1, flexBasis: 0, alignItems: 'center' },
  // .rm-next { text-align: center }
  next: { alignItems: 'center', justifyContent: 'center' },
});
