/**
 * The gate's leaf (device review, 30 Nov: "when the user flips a page it should naturally flow into
 * the checkpoint"): the leaf after the page that holds an unpassed Checkpoint. It lies in the page
 * strip where the next page would, on the Checkpoint_Screen's own coal, so a turn pulls it in and the
 * Checkpoint_Screen fades up over it without a seam. No text past the gate is ever laid out on it.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** The medallion's side, in pt. */
const MEDALLION = 76;

export const GateLeaf = memo(function GateLeaf({ page }: { readonly page: number }) {
  const t = useCopy();
  const tokens = useTokens();
  return (
    <View style={styles.fill} testID="reader-gate-leaf">
      <ShadowView
        style={[
          styles.medallion,
          {
            backgroundColor: tokens.colour.ansKbdBackground,
            boxShadow: [...tokens.shadow.ansKbd],
          },
        ]}
      >
        <Icon name="flag-checkered" size={34} colour="cpHeadSmallColor" />
      </ShadowView>
      <ThemedText textStyle="cpHeadB" colour="phoneDarkColor" style={styles.gap}>
        {t('reader.gateTitle')}
      </ThemedText>
      <ThemedText textStyle="cpHeadSmall" colour="cpHeadSmallColor" style={styles.small}>
        {t('reader.gatePage', { p: page })}
      </ThemedText>
      <ThemedText textStyle="cpFoot" colour="cpFootColor" style={styles.line}>
        {t('reader.gateLine')}
      </ThemedText>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  medallion: {
    width: MEDALLION,
    height: MEDALLION,
    borderRadius: MEDALLION / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: { marginTop: 22 },
  small: { marginTop: 6 },
  line: { marginTop: 18, textAlign: 'center' },
});
