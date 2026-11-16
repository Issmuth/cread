/**
 * `OrDivider`: `.or` (app.css:825-826), the word "or" in small capitals between two 1 pt rules, with
 * 18 pt above and below.
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface OrDividerProps {
  readonly text: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const OrDivider = memo(function OrDivider({ text, style, testID }: OrDividerProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const rule = (background: string) => [styles.rule, { height: s.orBeforeHeight, backgroundColor: background }];
  return (
    <View
      testID={testID}
      style={[
        styles.or,
        { gap: s.orGap, marginVertical: s.orMarginVertical, marginHorizontal: s.orMarginHorizontal },
        style,
      ]}
    >
      <View style={rule(tokens.colour.orBeforeBackground)} />
      <ThemedText textStyle="or" colour="orColor">
        {text}
      </ThemedText>
      <View style={rule(tokens.colour.orAfterBackground)} />
    </View>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center
  or: { flexDirection: 'row', alignItems: 'center' },
  // ::before, ::after { flex: 1 }
  rule: { flex: 1 },
});
