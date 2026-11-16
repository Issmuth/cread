/**
 * `.nav2` (app.css:361-362): the Back control, the screen heading on one line and an optional
 * trailing control, laid out as `grid-template-columns: 44px 1fr auto`, 44 pt high, reaching 10 pt
 * past the screen padding on each side, 14 pt above the content.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/controls';
import { useCopy } from '@/copy';
import { useBack, type ScreenId } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface Nav2Props {
  /** The screen the Back control leaves (its Flow_Map Back target applies without history). */
  readonly screen: ScreenId;
  readonly title: string;
  readonly trailing?: ReactNode;
}

export const Nav2 = memo(function Nav2({ screen, title, trailing }: Nav2Props) {
  const t = useCopy();
  const s = useTokens().size;
  const back = useBack(screen);
  return (
    <View
      style={[
        styles.row,
        { minHeight: s.nav2MinHeight, marginBottom: s.nav2MarginBottom, marginHorizontal: s.nav2MarginHorizontal },
      ]}
    >
      <IconButton icon="caret-left" variant="pb" accessibilityLabel={t('common.back')} onPress={back} />
      <ThemedText textStyle="nav2H2" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
      {trailing}
    </View>
  );
});

const styles = StyleSheet.create({
  // display: grid; align-items: center
  row: { flexDirection: 'row', alignItems: 'center' },
  // the 1fr column; white-space: nowrap; text-overflow: ellipsis
  title: { flex: 1, minWidth: 0 },
});
