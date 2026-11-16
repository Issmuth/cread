/** `.nav2` (app.css:361-362): the Back control (`.icon-btn.pb`) and the screen's heading. */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/controls';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export const Nav2 = memo(function Nav2({ title, onBack }: { readonly title: string; readonly onBack: () => void }) {
  const t = useCopy();
  const { size } = useTokens();
  return (
    <View
      style={[
        styles.nav2,
        { minHeight: size.nav2MinHeight, marginBottom: size.nav2MarginBottom, marginHorizontal: size.nav2MarginHorizontal },
      ]}
    >
      <IconButton variant="pb" icon="caret-left" accessibilityLabel={t('common.back')} onPress={onBack} />
      <ThemedText textStyle="nav2H2" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  // display: grid; grid-template-columns: 44px 1fr auto; align-items: center
  nav2: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, minWidth: 0 },
});
