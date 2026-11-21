/**
 * The reader Library_Card on the Card_Screen, `.libcard.me-card` (index.html:98-102, app.css:410-420,
 * Requirement 22.1, 22.2): 18 pt below the heading, the head "CREAD LENDING LIBRARY", then `.lc-row`
 * with the 64 pt face beside the card name (17 pt bold, wrapping anywhere), "Reader no. {number}" and
 * "Member since {month year}", and the red Stamp "Admitted {date}" 14 pt from the right edge and
 * 12 pt from the bottom edge (`.me-card .stamps`).
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { CardText, Face, LibraryCard, Stamp } from '@/components/cards';
import { useCopy } from '@/copy';
import type { FaceChoice, ReaderCard } from '@/domain';
import { admittedDate, monthYear, readerNumber } from '@/engines/onboardingSetup';
import { useTokens } from '@/theme/ThemeProvider';

/** index.html:98 `style="margin-top:18px"`. */
export const CARD_MARGIN_TOP = 18;

export interface ReaderCardPreviewProps {
  readonly card: ReaderCard;
  /** The Trimmed_Name, or "" for "your_name". */
  readonly name: string;
  readonly choice: FaceChoice;
  readonly photo: string | null;
  /** Whether the photo is toned after dark, as the User has it now. */
  readonly toned: boolean;
}

export const ReaderCardPreview = memo(function ReaderCardPreview({ card, name, choice, photo, toned }: ReaderCardPreviewProps) {
  const t = useCopy();
  const s = useTokens().size;
  return (
    <LibraryCard
      testID="card-preview"
      head={t('card.head')}
      style={{ marginTop: CARD_MARGIN_TOP, paddingBottom: s.meCardPaddingBottom }}
    >
      <View style={[styles.row, { gap: s.lcRowGap }]}>
        <Face testID="card-face" choice={choice} photoUri={photo} toned={toned} size={s.avBigWidth} />
        <View style={styles.text}>
          <CardText testID="card-name" textStyle="lcRowB">
            {name === '' ? t('card.noName') : name}
          </CardText>
          <CardText textStyle="lcRowDivSpan">{t('card.readerNo', { number: readerNumber(card.readerNo) })}</CardText>
          <CardText textStyle="lcRowDivSpan">{t('card.memberSince', { date: monthYear(card.memberSince) })}</CardText>
        </View>
      </View>
      <View style={[styles.stamps, { right: s.meCardStampsRight, bottom: s.meCardStampsBottom, gap: s.meCardStampsGap }]}>
        <Stamp text={t('card.admitted', { date: admittedDate(card.admitted) })} />
      </View>
    </LibraryCard>
  );
});

const styles = StyleSheet.create({
  // .lc-row { display: flex; align-items: center }
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .me-card .stamps { position: absolute; display: flex }
  stamps: { position: 'absolute', flexDirection: 'row' },
});
