/**
 * The Notification_Preview, `.well.notif` (app.css:859-862, index.html:203): a well with a 4 pt rim
 * and 22 pt corners, 18 pt below the options, holding the fire icon in `ember` on the `coal-deep`
 * `.rowic` recess beside the title "Cread · {time}" (`aria-live="polite"`, announced when the time
 * changes, 24.5, 72.5) over the body in the active theme's wording.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useIosAnnounce } from '@/screens/setup/Hint';

export interface NotificationPreviewProps {
  readonly title: string;
  readonly body: string;
}

export const NotificationPreview = memo(function NotificationPreview({ title, body }: NotificationPreviewProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const c = tokens.colour;
  useIosAnnounce(title, true);
  return (
    <ShadowView
      testID="notification-preview"
      style={[
        styles.notif,
        {
          gap: s.notifGap,
          marginTop: s.notifMarginTop,
          paddingVertical: s.notifPaddingVertical,
          paddingHorizontal: s.notifPaddingHorizontal,
          borderRadius: s.notifBorderRadius,
          borderWidth: s.notifBorderWidth,
          borderColor: c.wellBorderColor,
          backgroundColor: c.wellBackground,
          boxShadow: [...tokens.shadow.well],
        },
      ]}
    >
      <ShadowView
        {...HIDDEN_FROM_SCREEN_READERS}
        style={[
          styles.rowic,
          {
            width: s.rowicWidth,
            height: s.rowicHeight,
            borderRadius: s.rowicBorderRadius,
            backgroundColor: c.notifRowicBackground,
            boxShadow: [...tokens.shadow.notifRowic],
          },
        ]}
      >
        <Icon name="fire-simple" size={tokens.text.rowic.fontSize} colour="notifRowicColor" />
      </ShadowView>
      <View style={styles.text}>
        <ThemedText testID="notification-title" textStyle="notifB" colour="notifBColor" accessibilityLiveRegion="polite">
          {title}
        </ThemedText>
        <ThemedText textStyle="notifP" colour="wellColor" style={{ marginTop: s.notifPMarginTop }}>
          {body}
        </ThemedText>
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // display: grid; grid-template-columns: 36px 1fr; align-items: start
  notif: { flexDirection: 'row', alignItems: 'flex-start' },
  // .rowic { display: grid; place-items: center }
  rowic: { alignItems: 'center', justifyContent: 'center', flexGrow: 0, flexShrink: 0 },
  text: { flex: 1, minWidth: 0 },
});
