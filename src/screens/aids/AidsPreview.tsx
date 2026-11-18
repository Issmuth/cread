/**
 * The Aids_Screen's page preview (`.aids-wrap`, app.css:181-193; 42.1, 42.4, 42.5, 42.7): the two
 * Prototype paragraphs on the chosen paper, 478 pt tall and clipped, laid out by the Reader_Screen's
 * own line breaker with the chosen typeface, size and spacing, so the preview is the page. The line
 * focus veil sits at the Prototype's `--y: 158px`; Read aloud lights the first paragraph's words one
 * by one (`.say`).
 */
import { memo, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useCopy } from '@/copy';
import { PARAGRAPH_SEPARATOR } from '@/domain/bundledBook';
import { createScreenPager } from '@/engines/pagination';
import type { TextSpan } from '@/engines/readerLayout';
import type { AidsState } from '@/state/aids';
import { FOCUS_LINES, type PaperLook } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { PageLine } from '../reader/PageLine';
import { usePageFit } from '../reader/pagination/usePageFit';
import { FocusVeil } from '../reading/FocusVeil';
import { PaperTile } from '../reading/PaperTile';

/** `.focus { --y: 158px }`. */
const FOCUS_Y = 158;
const noop = () => undefined;

export interface AidsPreviewProps {
  readonly aids: Pick<AidsState, 'typeface' | 'size' | 'spacing' | 'lineFocus'>;
  readonly paper: PaperLook;
  readonly say: TextSpan | null;
}

/** The preview text and its first paragraph's end, for the Read aloud preview. */
export function usePreviewText(): { readonly text: string; readonly firstEnd: number } {
  const t = useCopy();
  const first = t('readingAids.preview1');
  return { text: [first, t('readingAids.preview2')].join(PARAGRAPH_SEPARATOR), firstEnd: first.length };
}

export const AidsPreview = memo(function AidsPreview({ aids, paper, say }: AidsPreviewProps) {
  const { size } = useTokens();
  const { width } = useWindowDimensions();
  const { text } = usePreviewText();
  const area = useMemo(() => ({ width, height: size.aidsWrapHeight }), [width, size.aidsWrapHeight]);
  const fit = usePageFit(aids, { top: size.pagePaddingTop, bottom: size.aidsWrapPagePaddingBottom, area });
  const lines = useMemo(() => createScreenPager(text, fit).lines(0), [text, fit]);
  const marks = useMemo(() => ({ say }), [say]);

  return (
    <View style={styles.wrap}>
      <PaperTile colour={paper.background} texture={paper.texture} />
      <View style={[styles.area, { top: fit.top, left: fit.left, width: fit.width, height: fit.height }]}>
        {lines.map((line) => (
          <PageLine
            key={line.start}
            text={text}
            line={line}
            marks={marks}
            fit={fit}
            ink={paper.ink}
            selected={null}
            hunting={false}
            huntFound={false}
            onWord={noop}
            onHit={noop}
            onMiss={noop}
          />
        ))}
      </View>
      <FocusVeil visible={aids.lineFocus} top={FOCUS_Y} height={FOCUS_LINES * fit.lineHeight} veil={paper.veil} />
    </View>
  );
});

const styles = StyleSheet.create({
  // .aids-wrap { position: absolute; inset: 0 0 auto 0; overflow: hidden }: its text keeps the 478 pt
  // page, while its paper runs down behind the panel, so no other ground shows round the panel's corners
  wrap: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  area: { position: 'absolute' },
});
