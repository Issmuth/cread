/**
 * The Shelf_Screen bookcase (`#fullcase`, `deal()` in app.js:390-415, Requirement 32): the sorted
 * books dealt onto planks as wide as the bookcase minus 40 pt, one Niche and Ledge per plank, each
 * plate naming the range it holds. In Spines view a plank may end with a pile or a leaning book;
 * the last plank ends with the bookend and the skull after dark when 134 pt are free (68.5). Every
 * deal drops the books in again (32.9) and tells the Spooky_Layer (67.13).
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import { BrassPlate, Faceout, Ledge, Niche, Spine } from '@/components/shelf';
import { shelfDealt, type EffectTarget } from '@/components/spooky/spookyEffects';
import { useCopy } from '@/copy';
import { deal, type ShelfRow, type ShelfSort, type ShelfView } from '@/engines/shelfLayout';
import { plankPlate, shelveDelay, type ShelvedBook } from '@/engines/shelfView';
import { plankEnded } from '@/engines/spookyDress';
import { useOpen } from '@/navigation';

import { coverSource } from '../library/parts/covers';

import { ShelfPile } from './ShelfPile';
import { Shelved } from './Shelved';

export interface ShelfPlanksProps {
  /** Already in the chosen sort order. */
  readonly books: readonly ShelvedBook[];
  readonly view: ShelfView;
  readonly sort: ShelfSort;
  /** The Finished shelf: every Spine carries the finished bead. */
  readonly done: boolean;
}

export const ShelfPlanks = memo(function ShelfPlanks({ books, view, sort, done }: ShelfPlanksProps) {
  const open = useOpen();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width));
  // Deal only once the bookcase is measured, so the books drop in once.
  const rows = useMemo(() => (width > 0 ? deal(books, width, view) : []), [books, width, view]);
  const dealt = `${view}.${sort}.${width}.${books.map((b) => b.key).join(',')}`;

  const boxes = useRef(new Map<string, EffectTarget>());
  const target = useCallback(
    (id: string) => (node: EffectTarget | null) => {
      if (node === null) boxes.current.delete(id);
      else boxes.current.set(id, node);
    },
    [],
  );
  useEffect(() => {
    if (width > 0) shelfDealt([...boxes.current.values()]);
  }, [dealt, width]);

  const onOpen = useCallback((b: ShelvedBook) => open('book', { book: b.key }), [open]);

  return (
    <View onLayout={onLayout} testID="shelf-case">
      {rows.map((row, r) => (
        <Plank
          key={`${dealt}.${r}`}
          row={row}
          r={r}
          last={r === rows.length - 1}
          ended={plankEnded(rows, r, view)}
          view={view}
          sort={sort}
          done={done}
          onOpen={onOpen}
          target={target}
        />
      ))}
    </View>
  );
});

interface PlankProps {
  readonly row: ShelfRow<ShelvedBook>;
  readonly r: number;
  readonly last: boolean;
  readonly ended: boolean;
  readonly view: ShelfView;
  readonly sort: ShelfSort;
  readonly done: boolean;
  readonly onOpen: (book: ShelvedBook) => void;
  readonly target: (id: string) => (node: EffectTarget | null) => void;
}

const Plank = memo(function Plank({ row, r, last, ended, view, sort, done, onOpen, target }: PlankProps) {
  const t = useCopy();
  const plate = plankPlate(row, sort);
  return (
    <>
      <Niche mode={view === 'covers' ? 'covers' : 'fixed'} joined={r > 0} ended={ended} testID={`plank-${r}`}>
        {row.stand.map((b, k) => {
          const source = view === 'covers' ? coverSource(b.book.cover) : undefined;
          return (
            <Shelved key={b.key} delay={shelveDelay(r, k)} target={target(b.key)}>
              {source !== undefined ? (
                <Faceout
                  source={source}
                  onPress={() => onOpen(b)}
                  accessibilityLabel={t('shelf.coverLabel', { title: b.t, author: b.a })}
                  testID={`cover-${b.key}`}
                />
              ) : (
                <Spine
                  book={{ ...b.book.spine, lean: row.lean && k === row.stand.length - 1 }}
                  done={done}
                  onPress={() => onOpen(b)}
                  testID={`spine-${b.key}`}
                />
              )}
            </Shelved>
          );
        })}
        {row.pile.length > 0 ? (
          <Shelved delay={shelveDelay(r, row.stand.length)} target={target(`pile-${r}`)}>
            <ShelfPile books={row.pile} done={done} onOpen={onOpen} />
          </Shelved>
        ) : null}
      </Niche>
      <Ledge last={last}>{plate !== null ? <BrassPlate label={plate} testID={`plate-${r}`} /> : null}</Ledge>
    </>
  );
});
