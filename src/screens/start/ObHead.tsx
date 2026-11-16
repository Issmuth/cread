/**
 * The top of the Sign_Up_Screen and Log_In_Screen (index.html:57-59, 76-78): `.ob-top` holding only
 * the Back control in its first 44 pt column (app.css:803), then the `.ob h2` heading and the `.lead`.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/controls';
import { useCopy } from '@/copy';
import { useBack } from '@/navigation';
import type { ScreenId } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface ObHeadProps {
  /** The screen the Back control leaves (16.8, 16.9). */
  readonly screen: ScreenId;
  readonly title: string;
  readonly lead: string;
}

export const ObHead = memo(function ObHead({ screen, title, lead }: ObHeadProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const t = useCopy();
  const back = useBack(screen);
  return (
    <>
      <View
        style={[
          styles.top,
          {
            gap: s.obTopGap,
            minHeight: s.obTopMinHeight,
            marginTop: s.obTopMarginTop,
            marginBottom: s.obTopMarginBottom,
            marginHorizontal: s.obTopMarginHorizontal,
          },
        ]}
      >
        <View style={{ width: s.obTopMinHeight }}>
          <IconButton testID="back" variant="pb" icon="caret-left" accessibilityLabel={t('common.back')} onPress={back} />
        </View>
      </View>
      <ThemedText textStyle="obH2" accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText textStyle="lead" colour="leadColor" style={{ marginTop: s.leadMarginTop }}>
        {lead}
      </ThemedText>
    </>
  );
});

const styles = StyleSheet.create({
  // .ob-top { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center }
  top: { flexDirection: 'row', alignItems: 'center' },
});
