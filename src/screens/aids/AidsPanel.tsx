/**
 * The reading aids panel (`.sheet.well.aids`, index.html:701-722; 42.1 to 42.4): a fixed part of the
 * Aids_Screen drawn as an open sheet. Typeface (each choice in its own face), Text size (15 to 26 pt
 * in steps of 1), Spacing, Paper (with its swatch) and the Line focus and Read aloud switches. Every
 * change is saved in the `aids` store at once, which the preview and the Reader_Screen follow.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Segmented, Stepper, Switch } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { useCopy } from '@/copy';
import { speechAvailable } from '@/device/speech';
import {
  AID_PAPERS,
  AID_SIZE_MAX,
  AID_SIZE_MIN,
  AID_SPACINGS,
  AID_TYPEFACES,
  type AidPaper,
  type AidSpacing,
  type AidsState,
  type AidTypeface,
} from '@/state/aids';
import { resolveFont } from '@/theme/fonts';
import { AID_FAMILY, paperSwatch } from '@/theme/readingPaper';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { DAILY_PART_TIMES, type DailyPartTime } from '@/state/dailyParts';

/** `.aid { grid-template-columns: 96px 1fr }`. */
const LABEL_COLUMN = 96;

function Aid({ label, divider, children }: { readonly label: string; readonly divider: boolean; readonly children: ReactNode }) {
  const { size, colour } = useTokens();
  return (
    <View
      style={[
        styles.aid,
        { minHeight: size.aidMinHeight },
        divider && { borderTopWidth: size.aidNextAidBorderTopWidth, borderTopColor: colour.aidNextAidBorderTopColor },
      ]}
    >
      <ThemedText textStyle="aid" colour="wellColor" style={{ width: LABEL_COLUMN }}>
        {label}
      </ThemedText>
      <View style={styles.control}>{children}</View>
    </View>
  );
}

export interface AidsPanelProps {
  readonly aids: AidsState;
  readonly onChange: (patch: Partial<AidsState>) => void;
  readonly onReadAloud: (on: boolean) => void;
  /** Today's book with Daily parts: when set, the panel shows the Daily parts row for it (UI review). */
  readonly parts?: { readonly on: boolean; readonly morning: DailyPartTime; readonly onChange: (choice: DailyPartChoice) => void };
}

/** The Daily parts row: off, or on with the morning time of the notification. */
export type DailyPartChoice = 'off' | DailyPartTime;

export const AidsPanel = memo(function AidsPanel({ aids, onChange, onReadAloud, parts }: AidsPanelProps) {
  const t = useCopy();
  const tokens = useTokens();
  const { size, colour, shadow } = tokens;
  const insets = useSafeAreaInsets();
  // each Typeface button is set in its own face at the `.seg button` weight
  const faceOf = (f: AidTypeface) => resolveFont(AID_FAMILY[f], tokens.text.segButton.weight);
  return (
    <ShadowView
      role="group"
      accessibilityLabel={t('readingAids.label')}
      style={[
        styles.sheet,
        {
          backgroundColor: colour.wellBackground,
          borderColor: colour.wellBorderColor,
          borderTopWidth: size.wellBorderWidth,
          borderLeftWidth: size.wellBorderWidth,
          borderRightWidth: size.wellBorderWidth,
          borderTopLeftRadius: size.sheetBorderTopLeftRadius,
          borderTopRightRadius: size.sheetBorderTopRightRadius,
          paddingTop: size.sheetPaddingTop,
          paddingHorizontal: size.sheetPaddingHorizontal,
          paddingBottom: size.aidsPaddingBottom + insets.bottom,
          boxShadow: shadow.sheet,
        },
      ]}
    >
      <ShadowView
        style={[
          styles.handle,
          {
            width: size.sheetBeforeWidth,
            height: size.sheetBeforeHeight,
            borderRadius: size.sheetBeforeBorderRadius,
            marginBottom: size.sheetBeforeMarginBottom,
            backgroundColor: colour.sheetBeforeBackground,
            boxShadow: shadow.sheetBefore,
          },
        ]}
      />
      <Aid label={t('readingAids.typeface')} divider={false}>
        <Segmented<AidTypeface>
          accessibilityLabel={t('readingAids.typeface')}
          value={aids.typeface}
          onChange={(typeface) => onChange({ typeface })}
          options={AID_TYPEFACES.map((f) => ({ value: f, label: t(`readingAids.${f}`), labelStyle: { fontFamily: faceOf(f) } }))}
        />
      </Aid>
      <Aid label={t('readingAids.size')} divider>
        <Stepper
          value={aids.size}
          min={AID_SIZE_MIN}
          max={AID_SIZE_MAX}
          onChange={(next) => onChange({ size: next })}
          display={t('readingAids.sizeValue', { s: aids.size })}
          decreaseLabel={t('readingAids.smaller')}
          increaseLabel={t('readingAids.larger')}
          colour="wellColor"
        />
      </Aid>
      <Aid label={t('readingAids.spacing')} divider>
        <Segmented<AidSpacing>
          accessibilityLabel={t('readingAids.spacing')}
          value={aids.spacing}
          onChange={(spacing) => onChange({ spacing })}
          options={AID_SPACINGS.map((s) => ({ value: s, label: t(`readingAids.${s}`) }))}
        />
      </Aid>
      <Aid label={t('readingAids.paper')} divider>
        <Segmented<AidPaper>
          accessibilityLabel={t('readingAids.paper')}
          value={aids.paper}
          onChange={(paper) => onChange({ paper })}
          options={AID_PAPERS.map((p) => ({ value: p, label: t(`readingAids.${p}`), swatch: paperSwatch(tokens, p) }))}
        />
      </Aid>
      {parts !== undefined ? (
        <Aid label={t('readingAids.dailyParts')} divider>
          <Segmented<DailyPartChoice>
            accessibilityLabel={t('readingAids.dailyParts')}
            value={parts.on ? parts.morning : 'off'}
            onChange={parts.onChange}
            options={[{ value: 'off', label: t('readingAids.partsOff') }, ...DAILY_PART_TIMES.map((time) => ({ value: time, label: time }))]}
          />
        </Aid>
      ) : null}
      <View
        style={[
          styles.twin,
          {
            gap: size.twinGap,
            paddingTop: size.twinPaddingTop,
            borderTopWidth: size.twinBorderTopWidth,
            borderTopColor: colour.twinBorderTopColor,
          },
        ]}
      >
        <Switch label={t('readingAids.lineFocus')} value={aids.lineFocus} onChange={(lineFocus) => onChange({ lineFocus })} style={styles.half} />
        {/* no speech in a browser without speech synthesis (85.2) */}
        {speechAvailable() ? <Switch label={t('readingAids.readAloud')} value={aids.readAloud} onChange={onReadAloud} style={styles.half} /> : null}
      </View>
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .sheet { position: absolute; inset: auto 0 0 0; z-index: 8 }
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 8 },
  handle: { alignSelf: 'center' },
  // .aid { display: grid; grid-template-columns: 96px 1fr; align-items: center }
  aid: { flexDirection: 'row', alignItems: 'center' },
  control: { flex: 1 },
  // .twin { display: grid; grid-template-columns: 1fr 1fr }
  twin: { flexDirection: 'row' },
  half: { flex: 1, flexBasis: 0 },
});
