/**
 * The Reader_Screen's foot (37.6, 37.7): `.read-foot` with "Checkpoint in {k} pages" (a link to the
 * next Checkpoint) and the page on screen with the percentage read, and, when the book is in a
 * race, the 4 pt `.pace` strip with the User's fill and one marker per other reader. The page number
 * opens the Go_To_Sheet (`onPage`, user review 30 Nov), in Hunt_Mode too.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface ReadFootProps {
  /** Canonical_Pages to the next unpassed Checkpoint, or null when there is none. */
  readonly pagesTo: number | null;
  readonly percent: number;
  /** The Canonical_Page on screen and the book's count; 0 pages while the book loads. */
  readonly page: number;
  readonly pages: number;
  readonly bottomInset: number;
  readonly disabled: boolean;
  readonly onCheckpoint: () => void;
  /** Opens the Go_To_Sheet; the page number is plain text without it. */
  readonly onPage?: () => void;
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
  const { pagesTo, percent, page, pages, bottomInset, disabled, onCheckpoint, onPage, pace } = props;
  const footText = (k: number) =>
    k === 0 ? t('reader.footCheckpointHere') : k === 1 ? t('reader.footCheckpointOne') : t('reader.footCheckpoint', { k });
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
            // grows up from the bottom when the link wraps at a large text size (73.2)
            minHeight: size.readFootHeight,
            paddingTop: size.readFootPaddingTop,
            paddingHorizontal: size.readFootPaddingHorizontal,
            // space-between leaves none once the two meet; the side padding keeps them apart
            columnGap: size.readFootPaddingHorizontal,
          },
        ]}
      >
        {pagesTo !== null ? (
          <GuideTarget id="checkpoint" style={styles.link}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`${footText(pagesTo)}. ${t('reader.footCheckpointGo')}`}
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={onCheckpoint}
              // the pace strip's 4 pt stays clear below a wrapped link; the 50 pt foot and 40 pt touch area are kept
              hitSlop={{ bottom: size.paceHeight }}
              style={[styles.link, { minHeight: size.readFootAMinHeight - size.paceHeight, marginBottom: size.paceHeight }]}
            >
              <ThemedText textStyle="readFoot" colour="readFootColor">
                {footText(pagesTo)}
              </ThemedText>
            </Pressable>
          </GuideTarget>
        ) : (
          <View />
        )}
        <GuideTarget id="goto" active={onPage !== undefined} style={styles.percent}>
          <Pressable
            accessibilityRole={onPage !== undefined ? 'button' : undefined}
            accessibilityLabel={pages > 0 ? t('reader.pageLabel', { n: page, of: pages, p: percent }) : undefined}
            accessibilityHint={onPage !== undefined ? t('goTo.open') : undefined}
            disabled={onPage === undefined}
            onPress={onPage}
            hitSlop={{ bottom: size.paceHeight }}
            style={[styles.percent, { minHeight: size.readFootAMinHeight - size.paceHeight, marginBottom: size.paceHeight }]}
            testID="reader-page-number"
          >
            <ThemedText textStyle="readFoot" colour="readFootColor">
              {pages > 0 ? t('reader.pageAndPercent', { n: page, p: percent }) : t('reader.percent', { p: percent })}
            </ThemedText>
          </Pressable>
        </GuideTarget>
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
  // the link gives way and wraps; the percentage stays whole
  link: { flexShrink: 1 },
  percent: { flexShrink: 0 },
  pace: { position: 'absolute', left: 0, right: 0, zIndex: 3 },
  fill: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  marker: { position: 'absolute' },
});
