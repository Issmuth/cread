/**
 * The swap chat's entries (`ol.msgs`, index.html:1418-1424, app.css:723-740, Requirement 60.2 to 60.7,
 * 60.14, 60.15): a day line before each day's entries, the system lines, the messages with their
 * times (`.msg.mine` and `.msg.theirs`), the meet-up cards and the other member's typing indicator.
 *
 * A meet-up card shows who proposed it, its date chip, "{weekday}, {time}" and the place; then, for a
 * proposal to the User, "Agree" and "Another time"; for the User's own, "Waiting for {name}"; once
 * agreed, an "Agreed" Stamp. A card no longer open is drawn at 55 % (`.msg.meet.past`).
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Stamp } from '@/components/cards';
import { Button, Eyebrow } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { useCopy } from '@/copy';
import type { ChatEntry, ChatSystemEvent, ISODate, SwapChat } from '@/domain';
import { toISODate } from '@/engines/calendarDay';
import { dayAndMonth } from '@/engines/progressViews';
import { weekdayAndTime, weekdayOf } from '@/engines/raceViews';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { DateChip } from '../shared/DateChip';

/** `.msg.meet.past{opacity:.55}`. */
const PAST_OPACITY = 0.55;
/** `.msg{max-width:84%}`, `.msg.meet{width:84%}`. */
const MSG_WIDTH = '84%';
/** `.msg-sys{max-width:31ch}`: about 31 characters of 12.5 pt text. */
const SYS_MAX_WIDTH = 240;

export interface ChatEntriesProps {
  readonly chat: SwapChat;
  readonly userId: string;
  readonly today: ISODate;
  readonly onAgree: (proposalId: string) => void;
  readonly onAnotherTime: (proposalId: string) => void;
}

export const ChatEntries = memo(function ChatEntries({ chat, userId, today, onAgree, onAnotherTime }: ChatEntriesProps) {
  const t = useCopy();
  const s = useTokens().size;
  const items: ReactNode[] = [];
  let lastDay: string | null = null;
  for (const entry of chat.entries) {
    const day = toISODate(entry.at);
    if (day !== lastDay) {
      lastDay = day;
      const { day: d, month } = dayAndMonth(day);
      items.push(
        <ThemedText key={`day-${day}`} textStyle="msgDay" colour="msgDayColor" style={styles.centre}>
          {day === today ? t('swapChat.today') : t('swapChat.dayLabel', { weekday: weekdayOf(day), day: d, month })}
        </ThemedText>,
      );
    }
    items.push(<Entry key={entry.id} entry={entry} chat={chat} userId={userId} onAgree={onAgree} onAnotherTime={onAnotherTime} />);
  }
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: s.msgsGap }} testID="chat-entries">
      {items}
      {chat.typing ? <Typing name={chat.with.name} /> : null}
    </View>
  );
});

function systemText(event: ChatSystemEvent, t: ReturnType<typeof useCopy>): string {
  switch (event.kind) {
    case 'intro':
      return t('swapChat.systemLine');
    case 'meetUpSet': {
      const m = event.meetUp;
      const { day, month } = dayAndMonth(m.day);
      return t('swapChat.meetUpSet', { weekday: weekdayOf(m.day), day, month, time: m.time, place: m.place.name });
    }
    case 'handedOver':
      return t('swapChat.handedOver');
    case 'closed':
      return t('swapChat.closed');
  }
}

interface EntryProps {
  readonly entry: ChatEntry;
  readonly chat: SwapChat;
  readonly userId: string;
  readonly onAgree: (id: string) => void;
  readonly onAnotherTime: (id: string) => void;
}

const Entry = memo(function Entry({ entry, chat, userId, onAgree, onAnotherTime }: EntryProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  if (entry.kind === 'system') {
    return (
      <ThemedText textStyle="msgSys" colour="msgSysColor" style={[styles.centre, { maxWidth: SYS_MAX_WIDTH }]} testID={`chat-sys-${entry.event.kind}`}>
        {systemText(entry.event, t)}
      </ThemedText>
    );
  }
  const mine = entry.from === userId;
  const bubble = [
    {
      paddingVertical: s.msgPaddingVertical,
      paddingHorizontal: s.msgPaddingHorizontal,
      borderRadius: s.msgBorderRadius,
    },
    mine
      ? {
          alignSelf: 'flex-end' as const,
          borderBottomRightRadius: s.msgMineBorderBottomRightRadius,
          backgroundColor: tokens.colour.msgMineBackground,
          boxShadow: tokens.shadow.msgMine,
        }
      : {
          alignSelf: 'flex-start' as const,
          borderBottomLeftRadius: s.msgTheirsBorderBottomLeftRadius,
          backgroundColor: tokens.colour.msgTheirsBackground,
          boxShadow: tokens.shadow.press,
        },
  ];
  const textColour = mine ? 'msgMineColor' : 'ink';

  if (entry.kind === 'message') {
    return (
      <ShadowView style={[bubble, { maxWidth: MSG_WIDTH }]} testID={`chat-msg-${entry.id}`}>
        <ThemedText textStyle="msg" colour={textColour}>
          {entry.text}
        </ThemedText>
        <ThemedText textStyle="msgTime" colour={textColour} style={{ marginTop: s.msgTimeMarginTop }}>
          {weekdayAndTime(entry.at).time}
        </ThemedText>
      </ShadowView>
    );
  }

  // a meet-up card
  const m = entry.meetUp;
  const { day, month } = dayAndMonth(m.day);
  const toUser = !mine && entry.state === 'open' && chat.open;
  return (
    <ShadowView
      style={[
        bubble,
        { width: MSG_WIDTH, paddingVertical: s.msgMeetPaddingVertical, paddingHorizontal: s.msgMeetPaddingHorizontal },
        entry.state === 'past' && { opacity: PAST_OPACITY },
      ]}
      testID={`chat-meet-${entry.id}`}
    >
      <Eyebrow
        text={t('swapChat.proposed', { who: mine ? t('swapChat.you') : chat.with.name })}
        colour={mine ? 'msgMineEyebrowColor' : 'msgMeetEyebrowColor'}
      />
      <View style={[styles.day, { gap: s.dayGap, minHeight: s.msgMeetDayMinHeight }]}>
        <DateChip day={String(day)} month={month} mine={mine} />
        <View style={styles.text}>
          <ThemedText textStyle="dayP" colour={textColour}>
            {t('swapChat.when', { weekday: weekdayOf(m.day), time: m.time })}
          </ThemedText>
          <ThemedText textStyle="daySmall" colour={mine ? 'msgMineDaySmallColor' : 'daySmallColor'} style={{ marginTop: s.daySmallMarginTop }}>
            {m.place.name}
          </ThemedText>
        </View>
      </View>
      {toUser ? (
        <View style={[styles.twin, { gap: s.twin2Gap, marginTop: s.twin2MarginTop }]}>
          <Button size="small" variant="coal" label={t('swapChat.agree')} onPress={() => onAgree(entry.id)} style={styles.half} testID={`chat-agree-${entry.id}`} />
          <Button
            size="small"
            variant="cream"
            label={t('swapChat.another')}
            onPress={() => onAnotherTime(entry.id)}
            style={styles.half}
            testID={`chat-another-${entry.id}`}
          />
        </View>
      ) : null}
      {mine && entry.state === 'open' ? (
        <ThemedText textStyle="msgMeetWait" colour="msgMeetWaitColor" style={{ marginTop: s.msgMeetWaitMarginTop }}>
          {t('swapChat.waiting', { name: chat.with.name })}
        </ThemedText>
      ) : null}
      {entry.state === 'agreed' ? (
        <Stamp
          text={t('swapChat.agreed')}
          style={{ alignSelf: 'flex-start', marginTop: s.msgMeetStampMarginTop, marginBottom: s.msgMeetStampMarginBottom, marginHorizontal: s.msgMeetStampMarginHorizontal }}
        />
      ) : null}
    </ShadowView>
  );
});

/** `.msg.typing`: three dots in a bubble of theirs (60.5). */
const Typing = memo(function Typing({ name }: { readonly name: string }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <ShadowView
      accessible
      accessibilityLabel={t('swapChat.typing', { name })}
      style={[
        styles.typing,
        {
          gap: s.msgTypingGap,
          paddingVertical: s.msgTypingPaddingVertical,
          paddingHorizontal: s.msgTypingPaddingHorizontal,
          borderRadius: s.msgBorderRadius,
          borderBottomLeftRadius: s.msgTheirsBorderBottomLeftRadius,
          backgroundColor: tokens.colour.msgTheirsBackground,
          boxShadow: tokens.shadow.press,
        },
      ]}
      testID="chat-typing"
    >
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{ width: s.msgTypingIWidth, height: s.msgTypingIHeight, borderRadius: s.msgTypingIWidth / 2, backgroundColor: tokens.colour.msgTypingIBackground }}
        />
      ))}
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  // .msg-day, .msg-sys { justify-self: center; text-align: center }
  centre: { alignSelf: 'center', textAlign: 'center' },
  day: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  twin: { flexDirection: 'row' },
  half: { flex: 1 },
  // .msg.typing { display: flex }
  typing: { flexDirection: 'row', alignSelf: 'flex-start' },
});
