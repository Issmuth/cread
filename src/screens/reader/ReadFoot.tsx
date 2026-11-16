/**
 * The Reader_Screen's foot (37.6, 37.7): `.read-foot` with "Checkpoint in {k} pages" (a link to the
 * next Checkpoint) and the percentage read, over a fade into the paper, and, when the book is in a
 * race, the 4 pt `.pace` strip with the User's fill and one marker per other reader.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { footFade } from '@/theme/readingPaper';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface ReadFootProps {
  /** Canonical_Pages to the next unpassed Checkpoint, or null when there is none. */
  readonly pagesTo: number | null;
  readonly percent: number;
  readonly paper: string;
  readonly bottomInset: number;
  readonly disabled: boolean;
  readonly onCheckpoint: () => void;
  /** Other race readers' positions in percent of the book; null when the book is in no race. */
  readonly pace: readonly number[] | null;
}

/** Number words for two to nine readers ("two are behind"). */
const COUNT_KEYS = [
  'reader.count.2',
  'reader.count.3',
  'reader.count.4',
  'reader.count.5',
  'reader.count.6',
  'reader.count.7',
  'reader.count.8',
  'reader.count.9',
] as const;

export const ReadFoot = memo(function ReadFoot(props: ReadFootProps) {
  const { pagesTo, percent, paper, bottomInset, disabled, onCheckpoint, pace } = props;
  const t = useCopy();
  const { size, colour, shadow } = useTokens();
  const ahead = pace?.filter((p) => p > percent).length ?? 0;
  const behind = (pace?.length ?? 0) - ahead;
  const word = (n: number) => {
    const key = COUNT_KEYS[n - 2];
    return key === undefined ? String(n) : t(key);
  };
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const aheadText =
    ahead === 0 ? t('reader.paceAhead.0') : ahead === 1 ? t('reader.paceAhead.1') : t('reader.paceAhead.n', { n: cap(word(ahead)) });
  const behindText =
    behind === 0 ? t('reader.paceBehind.0') : behind === 1 ? t('reader.paceBehind.1') : t('reader.paceBehind.n', { n: word(behind) });

  return (
    <>
      <View
        style={[
          styles.foot,
          {
            bottom: bottomInset,
            height: size.readFootHeight,
            paddingTop: size.readFootPaddingTop,
            paddingHorizontal: size.readFootPaddingHorizontal,
            backgroundImage: footFade(paper),
          },
        ]}
      >
        {pagesTo !== null ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t('reader.footCheckpointLabel', { k: pagesTo })}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onCheckpoint}
            style={{ minHeight: size.readFootAMinHeight }}
          >
            <ThemedText textStyle="readFoot" colour="readFootColor">
              {t('reader.footCheckpoint', { k: pagesTo })}
            </ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        <ThemedText textStyle="readFoot" colour="readFootColor">
          {t('reader.percent', { p: percent })}
        </ThemedText>
      </View>
      {pace !== null ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('reader.paceLabel', { p: percent, ahead: aheadText, behind: behindText })}
          style={[styles.pace, { bottom: bottomInset, height: size.paceHeight, backgroundColor: colour.paceBackground }]}
        >
          <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colour.paceIBackground }]} />
          {pace.map((at, i) => (
            <View
              key={i}
              style={[
                styles.marker,
                {
                  left: `${at}%`,
                  top: size.paceBTop,
                  width: size.paceBWidth,
                  height: size.paceBHeight,
                  marginLeft: size.paceBMarginLeft,
                  borderRadius: size.paceBWidth / 2,
                  backgroundColor: colour.paceBBackground,
                  boxShadow: shadow.paceB,
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  // .read-foot { position: absolute; inset: auto 0 0 0; display: flex; justify-content: space-between; z-index: 2 }
  foot: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', zIndex: 2 },
  // .pace { position: absolute; inset: auto 0 0 0; z-index: 3 }
  pace: { position: 'absolute', left: 0, right: 0, zIndex: 3 },
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  marker: { position: 'absolute' },
});
