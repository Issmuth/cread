/**
 * `ListRow`: `.row` (app.css:384-390), three columns: a 36 pt leading item (a `RowIcon`, avatar,
 * cover or seal), the text (`p` with its bold title and a `small` line) and an end item (an icon such
 * as the caret, or a control such as a small button). A row with `onPress` is a link (`a.row`).
 * `divider` draws the rule of `.row+.row`.
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Icon, type IconName } from '@/components/vector';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';

import { ShadowView } from './InsetShadow';

/** `.rowic`: the 36 pt coal tile with an icon (19 pt). */
export const RowIcon = memo(function RowIcon({ icon }: { readonly icon: IconName }) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <ShadowView
      style={[
        styles.rowic,
        {
          width: s.rowicWidth,
          height: s.rowicHeight,
          borderRadius: s.rowicBorderRadius,
          backgroundColor: tokens.colour.rowicBackground,
          boxShadow: tokens.shadow.rowic,
        },
      ]}
    >
      <Icon name={icon} size={tokens.text.rowic.fontSize} colour="rowicColor" />
    </ShadowView>
  );
});

export interface ListRowProps {
  readonly leading?: ReactNode;
  readonly title: string;
  /** The title's colour, for a row on a dark panel (a Well's `wellColor`); the page's ink otherwise. */
  readonly titleColour?: ColourKey;
  readonly detail?: string;
  /** The detail line's colour on a dark panel; `rowSmallColor` (dark on paper) otherwise. */
  readonly detailColour?: ColourKey;
  /** An icon at the end (`.row>.i`, 18 pt). */
  readonly endIcon?: IconName;
  /** A control at the end, e.g. a small button. */
  readonly end?: ReactNode;
  readonly onPress?: () => void;
  readonly divider?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const ListRow = memo(function ListRow({
  leading,
  title,
  titleColour,
  detail,
  detailColour,
  endIcon,
  end,
  onPress,
  divider = false,
  accessibilityLabel,
  style,
  testID,
}: ListRowProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const rowStyle = [
    styles.row,
    { gap: s.rowGap, minHeight: s.rowMinHeight, paddingVertical: s.rowPaddingVertical, paddingHorizontal: s.rowPaddingHorizontal },
    divider && { borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: tokens.colour.rowNextRowBorderTopColor },
    style,
  ];
  const content = (
    <>
      <View style={[styles.lead, { width: s.rowicWidth }]}>{leading}</View>
      <View style={styles.text}>
        <ThemedText textStyle="rowPB" colour={titleColour}>
          {title}
        </ThemedText>
        {detail !== undefined ? (
          <ThemedText
            textStyle="rowSmall"
            colour={detailColour ?? 'rowSmallColor'}
            style={[{ marginTop: s.rowSmallMarginTop }, detailColour !== undefined && styles.detailOnDark]}
          >
            {detail}
          </ThemedText>
        ) : null}
      </View>
      {endIcon !== undefined ? <Icon name={endIcon} size={s.rowIconFontSize} colour="rowIconColor" /> : null}
      {end}
    </>
  );
  if (onPress === undefined) {
    return (
      <View testID={testID} style={rowStyle}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? (detail === undefined ? title : `${title}, ${detail}`)}
      onPress={onPress}
      style={rowStyle}
    >
      {content}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // a step back from the title on a dark panel, as `rowSmallColor` is on paper
  detailOnDark: { opacity: 0.72 },
  // display: grid; grid-template-columns: 36px 1fr auto; align-items: center
  row: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  lead: { alignItems: 'center', justifyContent: 'center', flexGrow: 0, flexShrink: 0 },
  text: { flex: 1, minWidth: 0 },
  // display: grid; place-items: center
  rowic: { alignItems: 'center', justifyContent: 'center' },
});
