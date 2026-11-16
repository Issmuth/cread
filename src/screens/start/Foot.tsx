/**
 * `.foot` (app.css:808): the block at the bottom of an onboarding screen's content, at least 22 pt
 * below what comes before it, its items 10 pt apart; and `.fine` (app.css:376), the centred fine print.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export const Foot = memo(function Foot({ children }: { readonly children: ReactNode }) {
  const tokens = useTokens();
  return (
    <View style={[styles.foot, { paddingTop: tokens.size.footPaddingTop, gap: tokens.size.footGap }]}>{children}</View>
  );
});

export const FinePrint = memo(function FinePrint({ text }: { readonly text: string }) {
  return (
    <ThemedText textStyle="fine" colour="fineColor" style={styles.fine}>
      {text}
    </ThemedText>
  );
});

const styles = StyleSheet.create({
  // margin-top: auto; display: grid
  foot: { marginTop: 'auto', alignSelf: 'stretch' },
  // .fine { text-align: center }
  fine: { textAlign: 'center' },
});
