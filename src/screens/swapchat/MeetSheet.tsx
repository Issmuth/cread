/**
 * The Meet_Sheet (`#meetSheet`, index.html:1432-1451, app.css:657-675, app.js:860-915, Requirement 60.8
 * to 60.14, 60.19): "Propose a meet-up", the Day (the up to 4 days after today that end on the swap's
 * lapse date), the Time (11:00, 15:00, 18:30 or Other), the Place list, "Another public place" with
 * its search and "Save to my places", the source footnote, "Send the proposal" and "Cancel".
 *
 * - The day chosen first is the weekday a club both members share meets on, else the first day; the
 *   time 15:00 (60.9).
 * - Places: the shared clubs' meeting places, then the User's saved places, with a place found by
 *   search added on top (60.10, 60.13). Every place comes from one of these, never a home address (60.19).
 */
import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, errorCodeOf, FieldHint, FieldInput, SearchField, Segmented, ToggleRow, type SegmentOption } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { BottomSheet } from '@/components/sheets';
import { Icon } from '@/components/vector';
import { errorCopy, useCopy } from '@/copy';
import type { ISODate, MeetPlaceOption, PublicPlace, SwapId } from '@/domain';
import { addDays } from '@/engines/calendarDay';
import { dayAndMonth } from '@/engines/progressViews';
import { weekdayName, weekdayOf } from '@/engines/raceViews';
import { useClubPlaces, useMeetPlaces, usePlaceSearch, useProposeMeetUpMutation } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { FieldLabel } from '../newrace/NewRaceParts';

/** The days offered end on the lapse date: at most this many (60.8). */
const DAYS_OFFERED = 4;
/** The Time choices (index.html:1438) and the one chosen first (60.9). */
const TIMES = ['11:00', '15:00', '18:30'] as const;
const FIRST_TIME = '15:00';
/** `<input type="time" value="17:00">` behind "Other" (index.html:1439). */
const OTHER_TIME = '17:00';
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The days on offer: up to 4 ending on `lapse`, all after `today` (60.8). */
export function meetDays(today: ISODate, lapse: ISODate): ISODate[] {
  const days: ISODate[] = [];
  for (let k = DAYS_OFFERED - 1; k >= 0; k--) {
    const day = addDays(lapse, -k);
    if (day > today) days.push(day);
  }
  return days;
}

/** A meeting place as the Public_Place a proposal names; a club's place typed by hand has no street. */
function asPublic(option: MeetPlaceOption): PublicPlace {
  const p = option.place;
  return { name: p.name, street: p.street ?? '', type: p.type ?? 'café' };
}

export interface MeetSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly swapId: SwapId;
  readonly name: string;
  readonly today: ISODate;
  readonly lapse: ISODate;
}

export const MeetSheet = memo(function MeetSheet({ open, onClose, swapId, name, today, lapse }: MeetSheetProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const listed = useMeetPlaces(swapId).data ?? [];
  const clubPlaces = useClubPlaces().data ?? [];
  const propose = useProposeMeetUpMutation();

  const days = useMemo(() => meetDays(today, lapse), [today, lapse]);
  const shared = listed.find((o) => o.source === 'club');
  const clubDay = shared?.source === 'club' ? clubPlaces.find((c) => c.clubName === shared.clubName)?.day : undefined;
  const firstDay = days.find((d) => clubDay !== undefined && weekdayOf(d) === weekdayName(clubDay)) ?? days[0];

  const [day, setDay] = useState<ISODate | null>(null);
  const [time, setTime] = useState<string>(FIRST_TIME);
  const [other, setOther] = useState(OTHER_TIME);
  const [found, setFound] = useState<PublicPlace[]>([]);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [save, setSave] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const q = query.trim();
  const results = usePlaceSearch(q, { enabled: searching && q !== '' });
  const options: MeetPlaceOption[] = [...found.map((place) => ({ source: 'search' as const, place })), ...listed];
  const chosen = options.find((o) => o.place.name === placeName) ?? options[0];
  const shownDay = day !== null && days.includes(day) ? day : firstDay;
  const at = time === 'other' ? other : time;

  const dayOptions: SegmentOption<ISODate>[] = days.map((d) => ({
    value: d,
    label: t('meet.dayChip', {
      weekday: weekdayOf(d).slice(0, 3),
      day: dayAndMonth(d).day,
    }),
    accessibilityLabel: `${weekdayOf(d)} ${dayAndMonth(d).day}`,
  }));
  const timeOptions: SegmentOption<string>[] = [...TIMES.map((v) => ({ value: v, label: v })), { value: 'other', label: t('meet.other') }];
  const lapseDay = dayAndMonth(lapse);
  const ready = shownDay !== undefined && chosen !== undefined && CLOCK_TIME.test(at);

  const label = (o: MeetPlaceOption): string => {
    if (o.source === 'search') return t('meet.placeFound', { street: o.place.street });
    if (o.source === 'saved') return t('meet.placeSaved', { street: o.place.street });
    return o.place.street !== undefined && o.place.street !== ''
      ? t('meet.placeClub', { street: o.place.street, club: o.clubName })
      : t('meet.placeClubOnly', { club: o.clubName });
  };

  const pick = (place: PublicPlace) => {
    setFound((was) => [place, ...was.filter((p) => p.name !== place.name)]);
    setPlaceName(place.name);
  };

  const send = async () => {
    if (!ready || shownDay === undefined || chosen === undefined) return;
    setError(null);
    try {
      await propose.mutateAsync({
        swapId,
        proposal: {
          day: shownDay,
          time: at,
          place: asPublic(chosen),
          saveToMyPlaces: chosen.source === 'search' && save,
        },
      });
      onClose();
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('meet.title')} kind="options" testID="meet-sheet">
      <ThemedText textStyle="optsSheetH3" colour="wellColor" accessibilityRole="header" style={{ marginBottom: s.optsSheetH3MarginBottom }}>
        {t('meet.title')}
      </ThemedText>
      <ThemedText textStyle="optsSheetP" colour="optsSheetPColor" style={{ marginBottom: s.optsSheetPMarginBottom }}>
        {t('meet.lead', { name })}
      </ThemedText>
      <FieldLabel text={`${t('meet.day')}  ${t('meet.dayNote', { day: lapseDay.day, month: lapseDay.month })}`} />
      {shownDay !== undefined ? (
        <Segmented options={dayOptions} value={shownDay} onChange={setDay} accessibilityLabel={t('meet.day')} testID="meet-day" />
      ) : null}
      <FieldLabel text={t('meet.time')} />
      <Segmented options={timeOptions} value={time} onChange={setTime} accessibilityLabel={t('meet.time')} testID="meet-time" />
      {time === 'other' ? (
        <FieldInput bare value={other} onChangeText={setOther} accessibilityLabel={t('meet.otherLabel')} maxLength={5} testID="meet-other" />
      ) : null}
      <FieldLabel text={t('meet.place')} />
      <View accessibilityRole="radiogroup" accessibilityLabel={t('meet.place')} style={{ gap: s.placesGap }} testID="meet-places">
        {options.map((o) => (
          <PlaceButton
            key={`${o.source}-${o.place.name}`}
            title={o.place.name}
            detail={label(o)}
            checked={o === chosen}
            onPress={() => setPlaceName(o.place.name)}
          />
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: searching }}
        onPress={() => setSearching((v) => !v)}
        style={[
          styles.more,
          {
            gap: s.placeMoreGap,
            marginTop: s.placeMoreMarginTop,
            paddingVertical: s.placePaddingVertical,
            paddingHorizontal: s.placePaddingHorizontal,
            borderRadius: s.placeBorderRadius,
            boxShadow: [...tokens.shadow.placeMore],
          },
        ]}
        testID="meet-more"
      >
        <Icon name="magnifying-glass" size={s.placeMoreIconFontSize} colour="placeMoreIconColor" />
        <ThemedText textStyle="placeB" colour="placeColor">
          {t('meet.more')}
        </ThemedText>
      </Pressable>
      {searching ? (
        <View style={{ marginTop: s.placefindMarginTop }} testID="meet-find">
          <SearchField
            inSheet
            value={query}
            onChangeText={setQuery}
            placeholder={t('meet.search')}
            accessibilityLabel={t('meet.searchLabel')}
            autoComplete="off"
            testID="meet-search"
          />
          {q !== '' && results.isSuccess ? (
            results.data.length === 0 ? (
              <ThemedText
                textStyle="pnone"
                colour="pnoneColor"
                style={{
                  paddingVertical: s.pnonePaddingVertical,
                  paddingHorizontal: s.pnonePaddingHorizontal,
                }}
                testID="meet-none"
              >
                {t('meet.noPlace')}
              </ThemedText>
            ) : (
              <View
                style={{
                  gap: s.presultsGap,
                  maxHeight: s.presultsMaxHeight,
                  overflow: 'hidden',
                }}
                testID="meet-results"
              >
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
                    testID={`meet-result-${p.name}`}
                  >
                    <ThemedText textStyle="presultB" colour="presultColor">
                      {p.name}
                    </ThemedText>
                    <ThemedText textStyle="presultSmall" colour="presultSmallColor">
                      {p.street}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            )
          ) : null}
          <ToggleRow inSheet label={t('meet.save')} detail={t('meet.saveDetail')} value={save} onChange={setSave} testID="meet-save" />
        </View>
      ) : null}
      <ThemedText textStyle="fine" colour="optsSheetPColor" style={{ marginTop: s.optsSheetFineMarginTop }}>
        {t('meet.fine', { name })}
      </ThemedText>
      <Button
        variant="coal"
        icon="calendar-blank"
        label={t('meet.send')}
        unavailable={!ready}
        onPress={send}
        style={{ marginTop: s.optsSheetBtnMarginTop }}
        testID="meet-send"
      />
      {error !== null ? <FieldHint text={error} tone="bad" /> : null}
      <Button variant="cream" label={t('meet.cancel')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="meet-cancel" />
    </BottomSheet>
  );
});

/** `.place`: a radio row of a place's name and where it came from. */
const PlaceButton = memo(function PlaceButton({
  title,
  detail,
  checked,
  onPress,
}: {
  readonly title: string;
  readonly detail: string;
  readonly checked: boolean;
  readonly onPress: () => void;
}) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={`${title}, ${detail}`}
      onPress={onPress}
      testID={`meet-place-${title}`}
    >
      <ShadowView
        style={{
          gap: s.placeGap,
          paddingVertical: s.placePaddingVertical,
          paddingHorizontal: s.placePaddingHorizontal,
          borderRadius: s.placeBorderRadius,
          backgroundColor: tokens.colour.placeBackground,
          boxShadow: checked ? tokens.shadow.placeChecked : tokens.shadow.place,
        }}
      >
        <ThemedText textStyle="placeB" colour="placeColor">
          {title}
        </ThemedText>
        <ThemedText textStyle="placeSmall" colour="placeSmallColor">
          {detail}
        </ThemedText>
      </ShadowView>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .place.more { display: flex; align-items: center; background: none }
  more: { flexDirection: 'row', alignItems: 'center' },
});
