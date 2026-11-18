/**
 * Places_Screen (51, `#places`, index.html:1622-1646, `drawPlaces()` in app.js:886-895, Requirement 64):
 * the lead line; "Your places", one row per saved place with "Remove"; "From your clubs", one row per
 * club meeting place with a blue "Club" Stamp; "Add a place" with its public-place search; and the
 * footnote.
 *
 * A search result is saved "saved today", once per place name, and the field is cleared (64.3). The
 * Settings_Screen row and the Meet_Sheet read the same saved places (64.5).
 */
import { memo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Stamp } from '@/components/cards';
import { BlockHead, DoneButton, errorCodeOf, FieldHint, ListRow, RowIcon, SearchField } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { ClubPlace, ISODate, PublicPlace, SavedPlace } from '@/domain';
import { dayAndMonth } from '@/engines/progressViews';
import { weekdayName } from '@/engines/raceViews';
import { useClubPlaces, usePlaceSearch, useRemovePlaceMutation, useSavedPlaces, useSavePlaceMutation } from '@/query';
import { useClock } from '@/query/clock';
import { toISODate } from '@/engines/calendarDay';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { XRule } from '../shared/XRule';
import { Press } from '../today/parts/Well';

/** About the two lists. */
const PLACEHOLDER_HEIGHT = 120;

export function PlacesScreen() {
  const t = useCopy();
  const s = useTokens().size;
  return (
    <CreadScreen testID="screen-places" spooky="places">
      <Nav2 screen="places" title={t('places.title')} />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }}>
        {t('places.lead')}
      </ThemedText>
      <MyPlaces />
      <View style={{ marginTop: s.blockMarginTop }}>
        <ClubPlaces />
      </View>
      <View style={{ marginTop: s.blockMarginTop }}>
        <AddPlace />
      </View>
      <XRule icon="lock-simple" text={t('places.fine')} testID="places-fine" />
    </CreadScreen>
  );
}

function MyPlaces() {
  const t = useCopy();
  const s = useTokens().size;
  const places = useSavedPlaces();
  return (
    <View testID="places-mine">
      <BlockHead title={t('places.mine')} />
      <QuerySection query={places} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(list) => (
          <Press rows>
            {list.length === 0 ? (
              <ThemedText
                textStyle="rowSmall"
                colour="rowSmallColor"
                style={{ paddingVertical: s.rowPaddingVertical, paddingHorizontal: s.rowPaddingHorizontal }}
                testID="places-none"
              >
                {t('places.none')}
              </ThemedText>
            ) : (
              list.map((p, i) => <SavedRow key={p.place.name} saved={p} divider={i > 0} />)
            )}
          </Press>
        )}
      </QuerySection>
    </View>
  );
}

const SavedRow = memo(function SavedRow({ saved, divider }: { readonly saved: SavedPlace; readonly divider: boolean }) {
  const t = useCopy();
  const today = toISODate(useClock().now());
  const remove = useRemovePlaceMutation();
  const { place } = saved;
  return (
    <ListRow
      leading={<RowIcon icon="map-pin" />}
      title={place.name}
      detail={savedLine(place.street, saved.savedOn, today, t)}
      end={
        <DoneButton
          size="small"
          variant="cream"
          label={t('places.remove')}
          doneLabel={t('places.remove')}
          accessibilityLabel={t('places.removeLabel', { name: place.name })}
          run={() => remove.mutateAsync(place.name)}
          testID={`places-remove-${place.name}`}
        />
      }
      divider={divider}
      testID={`places-saved-${place.name}`}
    />
  );
});

/** "{street} · saved 12 March", or "saved today" (app.js:866, 895). */
export function savedLine(street: string, savedOn: ISODate, today: ISODate, t: ReturnType<typeof useCopy>): string {
  if (savedOn === today) return t('places.savedToday', { street });
  const { day, month } = dayAndMonth(savedOn);
  return t('places.saved', { street, when: `${day} ${month}` });
}

function ClubPlaces() {
  const t = useCopy();
  const places = useClubPlaces();
  return (
    <View testID="places-clubs">
      <BlockHead title={t('places.clubs')} />
      <QuerySection query={places} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(list) =>
          list.length > 0 ? (
            <Press rows>
              {list.map((p, i) => (
                <ListRow
                  key={`${p.clubId}-${p.place.name}`}
                  leading={<RowIcon icon="users-three" />}
                  title={p.place.name}
                  detail={clubLine(p, t)}
                  end={<Stamp text={t('places.clubStamp')} ink="blue" inRow />}
                  divider={i > 0}
                  testID={`places-club-${p.clubId}`}
                />
              ))}
            </Press>
          ) : null
        }
      </QuerySection>
    </View>
  );
}

/** "Station Road · Night Shift meets here, Sundays 16:00", each part left out when unknown (app.js:891). */
export function clubLine(p: ClubPlace, t: ReturnType<typeof useCopy>): string {
  const street = p.place.street ?? '';
  const club = p.clubName;
  const when = p.day !== undefined && p.time !== undefined ? t('places.clubWhen', { day: weekdayName(p.day), time: p.time }) : '';
  if (street !== '' && when !== '') return t('places.club', { street, club, when });
  if (when !== '') return t('places.clubNoStreet', { club, when });
  if (street !== '') return t('places.clubNoWhen', { street, club });
  return t('places.clubOnly', { club });
}

function AddPlace() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = useSavePlaceMutation();
  const q = query.trim();
  const results = usePlaceSearch(q, { enabled: q !== '' });

  const pick = (place: PublicPlace) => {
    setError(null);
    save.mutate(place, {
      onSuccess: () => setQuery(''),
      onError: (reason) => setError(t(errorCopy(errorCodeOf(reason), 'action'))),
    });
  };

  return (
    <View testID="places-add">
      <BlockHead title={t('places.add')} />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('places.search')}
        accessibilityLabel={t('places.searchLabel')}
        autoComplete="off"
        testID="places-search"
      />
      {q !== '' && results.isSuccess ? (
        results.data.length === 0 ? (
          <ThemedText
            textStyle="pnone"
            colour="placesPnoneColor"
            style={{
              paddingVertical: s.pnonePaddingVertical,
              paddingHorizontal: s.pnonePaddingHorizontal,
            }}
            testID="places-noresult"
          >
            {t('places.noResult')}
          </ThemedText>
        ) : (
          <View style={{ gap: s.presultsGap }} testID="places-results">
            {results.data.map((p) => (
              <Pressable
                key={p.name}
                accessibilityRole="button"
                onPress={() => pick(p)}
                style={{
                  justifyContent: 'center',
                  minHeight: s.presultMinHeight,
                  paddingVertical: s.presultPaddingVertical,
                  paddingHorizontal: s.presultPaddingHorizontal,
                  borderRadius: s.presultBorderRadius,
                }}
                testID={`places-result-${p.name}`}
              >
                <ThemedText textStyle="presultB" colour="placesPresultColor">
                  {p.name}
                </ThemedText>
                <ThemedText textStyle="presultSmall" colour="placesPresultSmallColor">
                  {p.street}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        )
      ) : null}
      {error !== null ? <FieldHint text={error} tone="bad" live /> : null}
    </View>
  );
}
