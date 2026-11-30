/**
 * The New_Race_Screen's book picker (UI review): "Change" opens it over the form, so the chosen
 * readers, length and rules stay. Books on the User's Reading shelf, then Up next, then any book
 * found by a search of the catalogue; pressing one makes it the race's book and closes the sheet.
 */
import { memo, useMemo, useState } from 'react';
import { View } from 'react-native';

import { BlockHead, ListRow, SearchField } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { useCopy } from '@/copy';
import type { BookId } from '@/domain';
import { useBooks, useCatalogueSearch, useLibrary } from '@/query';

import { useContentVariant } from '../library/parts/covers';

export interface BookPickerSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onPick: (bookId: BookId) => void;
}

export const BookPickerSheet = memo(function BookPickerSheet({ open, onClose, onPick }: BookPickerSheetProps) {
  const t = useCopy();
  const [query, setQuery] = useState('');
  const library = useLibrary(useContentVariant(), { enabled: open }).data;
  const ids = useMemo(() => (library === undefined ? [] : [...library.reading, ...library.upNext]), [library]);
  const books = useBooks(ids, { enabled: open && ids.length > 0 }).data ?? [];
  const q = query.trim();
  const found = useCatalogueSearch(q, { enabled: open && q !== '' }).data ?? [];
  const reading = books.filter((b) => library?.reading.includes(b.id));
  const upNext = books.filter((b) => !library?.reading.includes(b.id));
  const pick = (id: BookId) => {
    onPick(id);
    setQuery('');
  };
  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('newRace.pickBook')} kind="options" testID="newrace-picker">
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('library.searchPlaceholder')}
        accessibilityLabel={t('library.searchLabel')}
        inSheet
        testID="newrace-picker-search"
      />
      {q !== '' ? (
        <View>
          {found.filter((card) => card.bookId !== undefined).slice(0, 8).map((card, i) => (
            <ListRow
              key={card.bookId ?? card.title}
              divider={i > 0}
              title={card.title}
              detail={card.author}
              onPress={() => card.bookId !== undefined && pick(card.bookId)}
              testID={`newrace-pick-${card.bookId}`}
            />
          ))}
        </View>
      ) : (
        <View>
          {reading.length > 0 ? <BlockHead title={t('newRace.pickReading')} /> : null}
          {reading.map((b, i) => (
            <ListRow key={b.id} divider={i > 0} title={b.title} detail={b.author} onPress={() => pick(b.id)} testID={`newrace-pick-${b.id}`} />
          ))}
          {upNext.length > 0 ? <BlockHead title={t('newRace.pickUpNext')} /> : null}
          {upNext.map((b, i) => (
            <ListRow key={b.id} divider={i > 0} title={b.title} detail={b.author} onPress={() => pick(b.id)} testID={`newrace-pick-${b.id}`} />
          ))}
        </View>
      )}
    </BottomSheet>
  );
});
