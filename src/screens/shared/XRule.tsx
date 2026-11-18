/**
 * `.fine.xrule` (app.css:698-699): a fine-print line with a leading icon where the Prototype has one
 * (the Exchange_Screen's rules and privacy note, the Members_Screen's meeting-place note).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface XRuleProps {
  readonly text: string;
  readonly icon?: IconName;
  readonly testID?: string;
}

export const XRule = memo(function XRule({ text, icon, testID }: XRuleProps) {
  const s = useTokens().size;
  return (
    <View style={[styles.xrule, { gap: s.xruleGap, marginTop: s.xruleMarginTop }]} testID={testID}>
      {icon !== undefined ? <Icon name={icon} size={s.xruleIconFontSize} colour="fineColor" style={{ marginTop: s.xruleIconMarginTop }} /> : null}
      <ThemedText textStyle="fine" colour="fineColor" style={styles.text}>
        {text}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  // .xrule { display: flex; align-items: flex-start; text-align: left }
  xrule: { flexDirection: 'row', alignItems: 'flex-start' },
  text: { flex: 1, minWidth: 0 },
});
