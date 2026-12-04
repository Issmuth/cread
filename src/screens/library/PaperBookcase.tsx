/**
 * The Library_Screen's second bookcase (index.html:457-462, Requirement 31.2): the User's Paper_Shelf
 * as Spines, each open-to-swap book with its dot, over the plate "On paper · {n}" (spooky "In the
 * flesh · {n}"). Every Spine and the plate open the Exchange_Screen (31.7).
 */
import { memo } from 'react';
import { View } from 'react-native';

import { QuerySection } from '@/components/QuerySection';
import { BrassPlate, Ledge, Niche, Spine } from '@/components/shelf';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import { useOpen } from '@/navigation';
import { useMyPaperShelf } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

/** `<div class="bookcase" style="margin-top:22px">` (index.html:457). */
const PAPER_CASE_MARGIN_TOP = 22;

export const PaperBookcase = memo(function PaperBookcase() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const shelf = useMyPaperShelf();
  const toExchange = () => open('exchange');
  return (
    <View style={{ marginTop: PAPER_CASE_MARGIN_TOP, marginBottom: s.bookcaseMarginBottom }} testID="library-paper">
      <QuerySection query={shelf} placeholderHeight={s.nicheShortHeight + s.nicheNextLedgeHeight}>
        {(books) => (
          <GuideTarget id="paper">
            <Niche variant="short">
              {books.map((book) => (
                <Spine
                  key={book.id}
                  book={book.spine}
                  open={book.openToSwap}
                  onPress={toExchange}
                  testID={`paper-${book.id}`}
                />
              ))}
            </Niche>
            <Ledge>
              <BrassPlate label={t('library.paperPlate', { n: books.length })} onPress={toExchange} testID="plate-paper" />
            </Ledge>
          </GuideTarget>
        )}
      </QuerySection>
    </View>
  );
});
