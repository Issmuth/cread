/**
 * The Contents_Screen (`#contents`, screen 22; 40.1 to 40.6): the Back control and "Contents", the
 * segmented control Chapters, "Notes · {n}" and "Words · {n}" showing one panel at a time (the Notes
 * panel first when opened from "Notes · {n}" on the Reader_Menu_Screen, `tab=notes`).
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { Segmented } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { pageAt } from '@/engines/readerLayout';
import { readerParams, useBack, useOpen } from '@/navigation';
import { useFriendsInBook, useNotesForBook, useSavedWords, useTodaySummary } from '@/query';

import { Nav2 } from '../reading/Nav2';
import { useReaderPicture, useSelfPicture } from '../reading/readerPicture';
import { useReaderBook } from '../reading/useReaderBook';
import { useBookParam, useReadingBook } from '../reading/useReadingBook';
import { chaptersModel } from './chaptersModel';
import { ChaptersPanel } from './ChaptersPanel';
import { NotesPanel, WordsPanel } from './NotesPanel';

type Panel = 'chapters' | 'notes' | 'words';

/** `<div class="seg" … style="margin-bottom:16px">` (index.html:648). */
const SEG_GAP = 16;

export function ContentsScreen() {
  const t = useCopy();
  const open = useOpen();
  const back = useBack('contents');
  const params = useLocalSearchParams<{ tab?: string }>();
  const [panel, setPanel] = useState<Panel>(params.tab === 'notes' ? 'notes' : params.tab === 'words' ? 'words' : 'chapters');
  const bookId = useBookParam();
  const book = useReaderBook(bookId);
  const { state, marks } = useReadingBook(bookId);
  const enabled = bookId !== null;
  const notes = useNotesForBook(bookId ?? '', { enabled });
  const friends = useFriendsInBook(bookId ?? '', { enabled });
  const saved = useSavedWords();
  const today = useTodaySummary();
  const picture = useReaderPicture();
  const self = useSelfPicture();

  const position = state.data?.positionOffset ?? 0;
  const furthest = state.data?.furthestPage ?? 0;
  const model = useMemo(
    () =>
      book === null
        ? null
        : chaptersModel({
            chapters: book.chapters,
            headings: book.headings,
            canonicalOffsets: book.canonicalOffsets,
            position,
            furthest,
            checkpoints: marks,
            friends: friends.data ?? [],
          }),
    [book, position, furthest, marks, friends.data],
  );
  const shown = notes.data?.shown ?? [];
  const words = (saved.data ?? []).filter((w) => w.bookId === bookId);
  const currentPage = book === null ? furthest : pageAt(book.canonicalOffsets, position);

  return (
    <CreadScreen spooky="contents" testID="screen-contents">
      <Nav2 title={t('contents.title')} onBack={back} />
      <Segmented<Panel>
        accessibilityLabel={t('contents.show')}
        value={panel}
        onChange={setPanel}
        options={[
          { value: 'chapters', label: t('contents.chapters') },
          { value: 'notes', label: t('contents.notesTab', { n: shown.length }) },
          { value: 'words', label: t('contents.wordsTab', { n: words.length }) },
        ]}
        style={{ marginBottom: SEG_GAP }}
      />
      {panel === 'chapters' && model !== null && book !== null && bookId !== null ? (
        <ChaptersPanel
          model={model}
          pages={book.pages}
          picture={(f) => picture(f.reader.avatar)}
          self={self}
          onChapter={(chapter) => open('reader', readerParams({ book: bookId, chapter }))}
          // A finished book shows its card; otherwise the row opens the reader at the last page.
          onLastPage={() =>
            furthest >= book.pages
              ? open('finished', { book: bookId })
              : open('reader', readerParams({ book: bookId, page: book.pages }))
          }
        />
      ) : null}
      {panel === 'notes' && bookId !== null ? (
        <NotesPanel
          notes={shown}
          waiting={notes.data?.waiting ?? 0}
          furthest={furthest}
          currentPage={currentPage}
          picture={(n) => picture(n.writer.avatar)}
          onNote={(n) => open('reader', readerParams({ book: bookId, page: n.note.page }))}
          onLeaveNote={() => open('note', { book: bookId, page: String(currentPage) })}
        />
      ) : null}
      {panel === 'words' ? <WordsPanel words={words} today={today.data?.date ?? null} onWord={() => open('words')} /> : null}
    </CreadScreen>
  );
}
