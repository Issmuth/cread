/**
 * The foot of the Reader_Menu_Screen (`.rm-acts`, `.rm-next`, app.css:932-939; 39.1, 39.3): the four
 * actions with their 26 pt icons, pushed to the foot (`margin-top: auto`), each scaled to 0.94 while
 * pressed, and "Checkpoint in {k} pages" under them.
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
  /** Pages to the next Checkpoint, or null when every Checkpoint is passed. */
  readonly next: number | null;
  readonly onContents: () => void;
  readonly onNotes: () => void;
  readonly onWords: () => void;
  readonly onHunt: () => void;
  readonly onCheckpoint: () => void;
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
    <>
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
      {props.next !== null ? (
        <Pressable
          accessibilityRole="link"
          onPress={props.onCheckpoint}
          style={[styles.next, { marginTop: size.rmNextMarginTop, minHeight: size.aRmNextMinHeight }]}
        >
          <ThemedText textStyle="rmNext" colour="rmNextColor">
            {t('readerMenu.nextLead')}
            <ThemedText textStyle="rmNextB" colour="rmNextBColor">
              {t('readerMenu.nextPages', { k: props.next })}
            </ThemedText>
          </ThemedText>
        </Pressable>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  // .rm-acts { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: auto }
  acts: { flexDirection: 'row', marginTop: 'auto' },
  // .rm-acts a { display: grid; justify-items: center }
  act: { flex: 1, flexBasis: 0, alignItems: 'center' },
  // .rm-next { text-align: center }
  next: { alignItems: 'center', justifyContent: 'center' },
});
