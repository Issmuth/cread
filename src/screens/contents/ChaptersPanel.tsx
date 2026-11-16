/**
 * The Contents_Screen's Chapters panel (index.html:650-669; 40.2 to 40.4): the folded earlier parts,
 * the User's part as a block of chapter rows, the folded later parts with their page count, and "The
 * last page", which opens the Finished_Screen. A book without parts lists its chapters in one block.
 */
import { memo } from 'react';
import { View } from 'react-native';

import type { AvatarPicture } from '@/components/cards';
import { BlockHead } from '@/components/controls';
import { useCopy } from '@/copy';
import type { ReaderPosition } from '@/domain';
import { useTokens } from '@/theme/ThemeProvider';

import { Press } from '../reading/Press';
import { ChapterRow } from './ChapterRow';
import type { ChapterItem, ChaptersModel, PartItem } from './chaptersModel';

/** `style="margin-top:14px"` on the folded rows (index.html:665). */
const INLINE_GAP = 14;

export interface ChaptersPanelProps {
  readonly model: ChaptersModel;
  readonly pages: number;
  readonly picture: (friend: ReaderPosition) => AvatarPicture;
  readonly self: AvatarPicture;
  readonly onChapter: (number: number) => void;
  readonly onLastPage: () => void;
}

export const ChaptersPanel = memo(function ChaptersPanel({ model, pages, picture, self, onChapter, onLastPage }: ChaptersPanelProps) {
  const t = useCopy();
  const { size } = useTokens();
  const who = (friends: readonly ReaderPosition[]) => friends.map((f) => ({ key: f.reader.id, picture: picture(f) }));
  const part = model.current;

  const chapterRow = (c: ChapterItem, i: number) => {
    const detail =
      c.mark === 'at'
        ? model.checkpointAt !== null
          ? t('contents.chapterHere', { p: model.currentPage, c: model.checkpointAt })
          : t('contents.chapterHereNoCheckpoint', { p: model.currentPage })
        : c.mark === 'ok' && c.checkpointPassed
          ? t('contents.chapterPassed', { p: c.startPage })
          : t('contents.chapterPage', { p: c.startPage });
    const people = who(c.friends);
    return (
      <ChapterRow
        key={c.number}
        mark={c.mark}
        title={t('contents.chapter', { n: c.inPart })}
        detail={detail}
        who={c.mark === 'at' ? [...people, { key: 'me', picture: self }] : people}
        divider={i > 0}
        onPress={() => onChapter(c.number)}
      />
    );
  };
  const foldedPart = (p: PartItem, i: number) => (
    <ChapterRow
      key={p.number}
      mark={p.read === p.chapters.length ? 'ok' : 'none'}
      title={t('contents.part', { n: p.number })}
      detail={t('contents.partDone', { c: p.chapters.length, k: p.checkpointsPassed, m: p.checkpoints })}
      who={who(p.friends)}
      divider={i > 0}
      onPress={() => onChapter(p.firstChapter)}
    />
  );
  const later = model.after;
  const firstLater = later[0];
  const lastLater = later[later.length - 1];

  return (
    <View>
      {model.before.length > 0 ? <Press>{model.before.map(foldedPart)}</Press> : null}
      {part !== null && part.number > 0 ? (
        <View style={{ marginTop: model.before.length > 0 ? size.blockMarginTop : 0 }}>
          <BlockHead title={t('contents.part', { n: part.number })} note={t('contents.partRead', { r: part.read, c: part.chapters.length })} />
          <Press>{part.chapters.map(chapterRow)}</Press>
        </View>
      ) : part !== null ? (
        <Press>{part.chapters.map(chapterRow)}</Press>
      ) : null}
      <Press style={{ marginTop: INLINE_GAP }}>
        {firstLater !== undefined && lastLater !== undefined ? (
          <ChapterRow
            mark="none"
            title={
              firstLater === lastLater
                ? t('contents.part', { n: firstLater.number })
                : t('contents.partsRange', { a: firstLater.number, b: lastLater.number })
            }
            detail={t('contents.pages', { n: pages - firstLater.startPage + 1 })}
            caret
            divider={false}
            onPress={() => onChapter(firstLater.firstChapter)}
          />
        ) : null}
        <ChapterRow
          mark="none"
          title={t('contents.lastPage')}
          detail={t('contents.lastPageLine', { P: pages })}
          caret
          divider={firstLater !== undefined}
          onPress={onLastPage}
        />
      </Press>
    </View>
  );
});
