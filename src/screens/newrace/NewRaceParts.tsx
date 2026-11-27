/**
 * The New_Race_Screen's parts (index.html:902-922, app.css:375, 980-989, Requirement 48.1, 48.4, 48.5):
 * - `FieldLabel`: `.flabel`;
 * - `BookPick`: `.press.pick`, the race book's cover, title, "{P} pages · {c} checkpoints" and "Change";
 * - `ReaderChips`: `.invite`, a toggle chip per friend and the "Invite by link" Done_Control;
 * - `RaceRulesPanel`: the "Even start" and "Ghost pace" toggles and the locked "Always on" row.
 */
import { memo } from 'react';
import { Image, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';

import { Avatar } from '@/components/cards';
import { Button, PickChip, SettingRow, ToggleRow } from '@/components/controls';
import { useCopy } from '@/copy';
import type { CatalogueBook, RaceRules, ReaderId, ReaderSummary } from '@/domain';
import { checkpointCount } from '@/engines/checkpoints';
import { useOpen } from '@/navigation';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Press } from '../race/parts/Panels';
import { useRacePicture } from '../race/parts/racePicture';
import { InviteLinkChip } from './InviteLinkChip';

export const FieldLabel = memo(function FieldLabel({ text, style }: { readonly text: string; readonly style?: StyleProp<TextStyle> }) {
  const s = useTokens().size;
  return (
    <ThemedText
      textStyle="flabel"
      colour="flabelColor"
      accessibilityRole="header"
      style={[{ marginTop: s.flabelMarginTop, marginBottom: s.flabelMarginBottom, marginHorizontal: s.flabelMarginHorizontal }, style]}
    >
      {text}
    </ThemedText>
  );
});

export interface BookPickProps {
  readonly book: CatalogueBook;
  /** The small line; "{P} pages · {c} checkpoints" when not given (the New_Club_Screen gives "{author} · {P} pages"). */
  readonly meta?: string;
  readonly testID?: string;
  /** "Change": the New_Race_Screen opens its book picker over the form (UI review). */
  readonly onChange?: () => void;
}

export const BookPick = memo(function BookPick({ book, meta, testID = 'newrace-book', onChange }: BookPickProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const source = coverSource(book.cover);
  return (
    <Press
      style={[styles.pick, { gap: s.pickGap, paddingVertical: s.pickPaddingVertical, paddingHorizontal: s.pickPaddingHorizontal }]}
      testID={testID}
    >
      {source !== undefined ? (
        <Image
          source={source}
          accessible={false}
          resizeMode="cover"
          style={{
            width: s.pickCoverWidth,
            height: s.pickCoverHeight,
            borderRadius: s.coverBorderRadius,
            boxShadow: [...tokens.shadow.cover],
          }}
        />
      ) : null}
      <View style={styles.text}>
        <ThemedText textStyle="pickB">{book.title}</ThemedText>
        <ThemedText textStyle="pickSmall" colour="pickSmallColor">
          {meta ?? t('newRace.bookMeta', { pages: book.pages, c: checkpointCount(book.pages) })}
        </ThemedText>
      </View>
      <Button size="small" variant="coal" label={t('newRace.change')} onPress={onChange ?? (() => open('library'))} testID="newrace-change" />
    </Press>
  );
});

export interface ReaderChipsProps {
  /** The readers to offer: friends, and on the New_Race_Screen members of the User's clubs too. */
  readonly friends: readonly { readonly reader: ReaderSummary }[];
  readonly chosen: ReadonlySet<ReaderId>;
  readonly onToggle: (id: ReaderId, on: boolean) => void;
  /** "Invite by link" after the chips (the New_Race_Screen's; the New_Club_Screen has none). */
  readonly inviteLink?: boolean;
  readonly testID?: string;
}

export const ReaderChips = memo(function ReaderChips({ friends, chosen, onToggle, inviteLink = true, testID = 'newrace-reader' }: ReaderChipsProps) {
  const s = useTokens().size;
  const picture = useRacePicture();
  return (
    <View style={[styles.invite, { gap: s.inviteGap }]} testID={`${testID}s`}>
      {friends.map(({ reader }) => (
        <PickChip
          key={reader.id}
          label={reader.name}
          leading={<Avatar picture={picture(reader.avatar)} size={s.pickChipAvWidth} textStyle="pickChipAv" />}
          selected={chosen.has(reader.id)}
          onPress={(on) => onToggle(reader.id, on)}
          testID={`${testID}-${reader.id}`}
        />
      ))}
      {inviteLink ? <InviteLinkChip /> : null}
    </View>
  );
});

export interface RaceRulesPanelProps {
  readonly rules: RaceRules;
  readonly onChange: (rules: RaceRules) => void;
}

/** `<div class="press" style="margin-bottom:18px">` (index.html:919). */
const RULES_MARGIN_BOTTOM = 18;

export const RaceRulesPanel = memo(function RaceRulesPanel({ rules, onChange }: RaceRulesPanelProps) {
  const t = useCopy();
  return (
    <Press style={{ marginBottom: RULES_MARGIN_BOTTOM }} testID="newrace-rules">
      <ToggleRow
        label={t('newRace.evenStart')}
        detail={t('newRace.evenStartDetail')}
        value={rules.evenStart}
        onChange={(evenStart) => onChange({ ...rules, evenStart })}
        testID="newrace-even-start"
      />
      <ToggleRow
        label={t('newRace.ghostPace')}
        detail={t('newRace.ghostPaceDetail')}
        value={rules.ghostPace}
        onChange={(ghostPace) => onChange({ ...rules, ghostPace })}
        divider
        testID="newrace-ghost-pace"
      />
      <SettingRow
        label={t('newRace.gated')}
        value={t('newRace.alwaysOn')}
        icon="lock-simple"
        tone="locked"
        divider
        accessibilityLabel={`${t('newRace.gated')}, ${t('newRace.alwaysOn')}`}
      />
    </Press>
  );
});

const styles = StyleSheet.create({
  // .pick { display: grid; grid-template-columns: auto 1fr auto; align-items: center }
  pick: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .invite { display: flex; flex-wrap: wrap }
  invite: { flexDirection: 'row', flexWrap: 'wrap' },
});
