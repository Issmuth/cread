/**
 * Add_Paper_Screen (41, `#addpaper`, index.html:1268-1289, app.css:751-753, Requirement 57.1 to 57.5):
 * the "Title, author or ISBN" search with "Scan the barcode", the catalogue's best match, the link to
 * add a book by hand, the Condition (Good), "Edition, if you know it", "Open to swap" (on), the ex
 * libris bookplate with the User's name and reader number, its line, and "Put it on my shelf".
 *
 * A scanned EAN-13 code fills the search and runs it (57.3); with camera access off the screen says
 * so under the search (57.4). "Put it on my shelf" waits for a match, adds it and opens the
 * Exchange_Screen (57.5).
 */
import { useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { SPOOKY_CARD_FILTER } from '@/components/cards/LibraryCard';
import { Button, errorCodeOf, Field, FieldHint, IconButton, SearchField, Segmented, TextLink, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { EmptyNote } from '@/components/states';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { errorCopy, useCopy } from '@/copy';
import { scanBarcode, scannerAvailable } from '@/device';
import type { CatalogueBook, PaperCondition } from '@/domain';
import { readerNumber } from '@/engines/onboardingSetup';
import { useOpen } from '@/navigation';
import { useAddPaperBookMutation, useBestMatch, useReaderCard } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme, useTokens } from '@/theme/ThemeProvider';

import { useConditions } from '../exchange/OwnBookSheet';
import { coverSource } from '../library/parts/covers';
import { Nav2 } from '../library/parts/Nav2';
import { FieldLabel } from '../newrace/NewRaceParts';
import { Foot } from '../start/Foot';
import { Press } from '../today/parts/Well';

/** `<img class="cover" width="40" height="60">` in the match row (index.html:1278). */
const MATCH_COVER = { width: 40, height: 60 } as const;
/** `style="margin-top:6px"` on the Condition label (index.html:1280). */
const CONDITION_MARGIN_TOP = 6;
/** `style="margin-top:18px"` on the toggle's panel (index.html:1283). */
const OPEN_MARGIN_TOP = 18;
/** `style="margin-top:12px"` on the bookplate line (index.html:1285). */
const FINE_MARGIN_TOP = 12;
/** `outline:1px solid; outline-offset:-5.5px` inside the 1.5 pt border: the inner rule sits 3 pt in. */
const PLATE_RULE_INSET = 3;
const PLATE_RULE_WIDTH = 1;

export function AddPaperScreen() {
  const t = useCopy();
  const open = useOpen();
  const conditions = useConditions();
  const [query, setQuery] = useState('');
  const [denied, setDenied] = useState(false);
  const [condition, setCondition] = useState<PaperCondition>('Good');
  const [edition, setEdition] = useState('');
  const [openToSwap, setOpenToSwap] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  const q = query.trim();
  const match = useBestMatch(q, { enabled: q !== '' });
  const book = q === '' ? null : (match.data ?? null);
  const add = useAddPaperBookMutation();

  const scan = async () => {
    const result = await scanBarcode();
    if (result.kind === 'ok') {
      setDenied(false);
      setQuery(result.code);
    } else if (result.kind === 'denied') setDenied(true);
  };

  const put = async () => {
    if (book === null || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      const ed = edition.trim();
      await add.mutateAsync({
        catalogueId: book.id,
        title: book.title,
        author: book.author,
        condition,
        openToSwap,
        ...(ed !== '' ? { edition: ed } : {}),
      });
      open('exchange');
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <CreadScreen testID="screen-addpaper" spooky="addpaper">
      <Nav2 screen="addpaper" title={t('addPaper.title')} />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('addPaper.search')}
        accessibilityLabel={t('addPaper.search')}
        // no scanner on the web (85.2)
        trailing={
          scannerAvailable() ? (
            <IconButton icon="camera" variant="pb" accessibilityLabel={t('addPaper.scan')} onPress={scan} testID="addpaper-scan" />
          ) : undefined
        }
        testID="addpaper-search"
      />
      {denied ? <FieldHint text={t('addPaper.cameraOff')} tone="bad" testID="addpaper-denied" /> : null}
      {book !== null ? <MatchRow book={book} /> : q !== '' && match.isSuccess ? <EmptyNote icon="books" text={t('addPaper.none')} testID="addpaper-none" /> : null}
      <TextLink label={t('addPaper.byHand')} align="start" accessibilityRole="link" onPress={() => open('addown')} testID="addpaper-byhand" />
      <FieldLabel text={t('own.condition')} style={{ marginTop: CONDITION_MARGIN_TOP }} />
      <Segmented options={conditions} value={condition} onChange={setCondition} accessibilityLabel={t('own.condition')} testID="addpaper-condition" />
      <Field label={t('addPaper.edition')} value={edition} onChangeText={setEdition} autoComplete="off" testID="addpaper-edition" />
      <Press style={{ marginTop: OPEN_MARGIN_TOP }}>
        <ToggleRow label={t('own.open')} detail={t('addPaper.openDetail')} value={openToSwap} onChange={setOpenToSwap} testID="addpaper-open" />
      </Press>
      <ExLibris />
      <ThemedText textStyle="fine" colour="fineColor" style={{ marginTop: FINE_MARGIN_TOP }}>
        {t('addPaper.bookplateFine')}
      </ThemedText>
      <Foot>
        <Button variant="coal" label={t('addPaper.put')} unavailable={book === null} onPress={put} testID="addpaper-put" />
        {error !== null ? <FieldHint text={error} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}

function MatchRow({ book }: { readonly book: CatalogueBook }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(book.cover);
  return (
    <Press
      style={[styles.pick, { gap: s.pickGap, paddingVertical: s.pickPaddingVertical, paddingHorizontal: s.pickPaddingHorizontal }]}
      testID="addpaper-match"
    >
      <View accessible accessibilityLabel={t('addPaper.found', { title: book.title, author: book.author })} style={[styles.pick, styles.text, { gap: s.pickGap }]}>
        {source !== undefined ? (
          <Image source={source} resizeMode="cover" style={[MATCH_COVER, { borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]} />
        ) : null}
        <View style={styles.text}>
          <ThemedText textStyle="pickB">{book.title}</ThemedText>
          <ThemedText textStyle="pickSmall" colour="pickSmallColor">
            {t('addPaper.meta', { author: book.author, year: book.year })}
          </ThemedText>
        </View>
      </View>
      <Icon name="check" size={s.pickIconFontSize} colour="pickIconColor" />
    </Press>
  );
}

/** `.exlibris`: the User's bookplate, a decorative card (hidden from screen readers, as `aria-hidden`). */
function ExLibris() {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const card = useReaderCard().data;
  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="addpaper-exlibris"
      style={[
        styles.plate,
        {
          width: s.exlibrisWidth,
          marginTop: s.exlibrisMarginTop,
          paddingTop: s.exlibrisPaddingTop,
          paddingBottom: s.exlibrisPaddingBottom,
          paddingHorizontal: s.exlibrisPaddingHorizontal,
          gap: s.exlibrisGap,
          backgroundColor: tokens.colour.exlibrisBackground,
          borderWidth: s.exlibrisBorderWidth,
          borderColor: tokens.colour.exlibrisBorderColor,
          boxShadow: [...tokens.shadow.exlibris],
          transform: [{ rotate: `${s.exlibrisRotate}deg` }],
          filter: theme === 'spooky' ? [...SPOOKY_CARD_FILTER] : undefined,
        },
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { margin: PLATE_RULE_INSET, borderWidth: PLATE_RULE_WIDTH, borderColor: tokens.colour.exlibrisOutlineColor }]} />
      <ThemedText textStyle="exlibrisSmall" colour="exlibrisSmallColor" style={styles.center}>
        {t('addPaper.exLibris').toUpperCase()}
      </ThemedText>
      <ThemedText textStyle="exlibrisB" colour="exlibrisColor" style={styles.center}>
        {card?.name ?? ''}
      </ThemedText>
      <ThemedText textStyle="exlibris" colour="exlibrisColor" style={styles.center}>
        {t('addPaper.readerNo', { no: readerNumber(card?.readerNo ?? 0) })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // .pick { display: grid; grid-template-columns: auto 1fr auto; align-items: center }
  pick: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .exlibris { align-self: center; display: grid; text-align: center }
  plate: { alignSelf: 'center' },
  center: { textAlign: 'center' },
});
