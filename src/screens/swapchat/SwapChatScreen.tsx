/**
 * Swap_Chat_Screen (46, `#swapchat`, index.html:1411-1455, app.css:715-748, Requirement 60): the other
 * member's name with the options button (the Chat_Sheet), the pinned swap row (to the Swap_Done_Screen),
 * the chat, and the composer with the calendar button (the Meet_Sheet), the message field and Send.
 *
 * - The other member's replies and typing come a moment after each call (60.5, 60.14), so the chat is
 *   read again while they type.
 * - "Another time" marks the proposal past, says so and opens the Meet_Sheet 400 ms later (60.7); the
 *   Swap_Done_Screen's Meet_Up row opens this screen with `meet=1`, which opens the Meet_Sheet 300 ms
 *   after the screen (59.8).
 * - The composer is disabled once the chat is closed (60.17, 60.18).
 * - A new entry, or the keyboard taking room, scrolls the chat to its newest entry
 *   (`chat.scrollTop=chat.scrollHeight`, app.js:504).
 */
import { useLocalSearchParams } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, TextInput, View, type LayoutChangeEvent, type ScrollViewInstance } from 'react-native';

import { backgroundStyle, errorCodeOf, FieldHint, IconButton, useNativeText } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { CreadScreen, FloatingBar, type FrameScrollProps } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { Icon } from '@/components/vector';
import { errorCopy, useCopy } from '@/copy';
import type { PaperBook, SwapChat, SwapView } from '@/domain';
import { addDays, toISODate } from '@/engines/calendarDay';
import { useAgreeMeetUpMutation, useDeclineMeetUpMutation, useSendChatMutation, useSwap, useSwapChat } from '@/query';
import { useOpen } from '@/navigation';
import { useClock } from '@/query/clock';
import { useMotionPolicy } from '@/theme/useMotionPolicy';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Nav2 } from '../library/parts/Nav2';
import { Press } from '../today/parts/Well';
import { ChatEntries } from './ChatEntries';
import { ChatSheet } from './ChatSheet';
import { MeetSheet } from './MeetSheet';
import { NotFoundScreen } from '@/screens/notfound/NotFound';

/** `maxlength="240"` (index.html:1452, 60.4). */
export const MESSAGE_MAX = 240;
/** The Meet_Sheet opens this long after the screen (59.8) or after "Another time" (60.7). */
const MEET_FROM_DONE_MS = 300;
const MEET_AFTER_DECLINE_MS = 400;
/** How often the chat is read again while the other member types. */
const TYPING_POLL_MS = 300;
/** A swap lapses unmet 7 days after it is agreed (59.12). */
const LAPSE_DAYS = 7;
/** About the pin and a few messages. */
const PLACEHOLDER_HEIGHT = 320;

export function SwapChatScreen() {
  const params = useLocalSearchParams<{ swap?: string; meet?: string }>();
  const id = params.swap ?? '';
  const swap = useSwap(id, { enabled: id !== '' });
  const chat = useSwapChat(id, {
    enabled: id !== '',
    refetchInterval: (query) => (query.state.data?.typing === true ? TYPING_POLL_MS : false),
  });
  if (id === '') return <NoSwap />;
  return (
    <QuerySection query={swap} placeholderHeight={PLACEHOLDER_HEIGHT}>
      {(v) => (
        <QuerySection query={chat} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(c) => <Chat view={v} chat={c} meetOnOpen={params.meet === '1'} />}
        </QuerySection>
      )}
    </QuerySection>
  );
}

function Chat({ view, chat, meetOnOpen }: { readonly view: SwapView; readonly chat: SwapChat; readonly meetOnOpen: boolean }) {
  const t = useCopy();
  const clock = useClock();
  const agree = useAgreeMeetUpMutation();
  const decline = useDeclineMeetUpMutation();
  const [sheet, setSheet] = useState(false);
  const [meet, setMeet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = toISODate(clock.now());
  const lapse = addDays(toISODate(view.swap.agreedAt), LAPSE_DAYS);
  const swapId = view.swap.id;
  const name = chat.with.name;
  const follow = useFollowNewest();

  useEffect(() => {
    if (!meetOnOpen) return;
    const timer = setTimeout(() => setMeet(true), MEET_FROM_DONE_MS);
    return () => clearTimeout(timer);
  }, [meetOnOpen]);

  const fail = (reason: unknown) => setError(t(errorCopy(errorCodeOf(reason), 'action')));
  const onAgree = (proposalId: string) => agree.mutate({ swapId, proposalId }, { onError: fail });
  const onAnotherTime = (proposalId: string) =>
    decline.mutate(
      { swapId, proposalId },
      {
        onSuccess: () => {
          setTimeout(() => setMeet(true), MEET_AFTER_DECLINE_MS);
        },
        onError: fail,
      },
    );

  return (
    <CreadScreen
      testID="screen-swapchat"
      layout="chat"
      spooky="swapchat"
      scrollRef={follow.ref}
      scrollProps={follow.scrollProps}
      bar={<Composer swapId={swapId} name={name} open={chat.open} onMeet={() => setMeet(true)} onError={setError} />}
    >
      <Nav2
        screen="swapchat"
        title={name}
        trailing={<IconButton icon="dots-three-vertical" variant="pb" accessibilityLabel={t('swapChat.options')} onPress={() => setSheet(true)} testID="chat-options" />}
      />
      <Pin view={view} />
      <ChatEntries chat={chat} userId={view.given.owner} today={today} onAgree={onAgree} onAnotherTime={onAnotherTime} />
      {error !== null ? <FieldHint text={error} tone="bad" /> : null}
      <ChatSheet open={sheet} onClose={() => setSheet(false)} swap={view.swap} reader={chat.with} />
      <MeetSheet open={meet} onClose={() => setMeet(false)} swapId={swapId} name={name} today={today} lapse={lapse} />
    </CreadScreen>
  );
}

/** Keeps the newest entry in view: when the content grows and when the area shrinks for the keyboard. */
function useFollowNewest() {
  const calm = useMotionPolicy();
  const ref = useRef<ScrollViewInstance>(null);
  const content = useRef(0);
  const area = useRef(0);
  const toEnd = () => ref.current?.scrollToEnd({ animated: !calm });
  const scrollProps: FrameScrollProps = {
    onContentSizeChange: (_w: number, height: number) => {
      if (content.current > 0 && height > content.current) toEnd();
      content.current = height;
    },
    onLayout: (e: LayoutChangeEvent) => {
      const height = e.nativeEvent.layout.height;
      if (area.current > 0 && height < area.current) toEnd();
      area.current = height;
    },
  };
  return { ref, scrollProps };
}

/** `.press.pick.xpin`: the swap's two covers, "Swap no. {no}" and "{given} for {received}" (index.html:1417). */
function Pin({ view }: { readonly view: SwapView }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  return (
    <Pressable accessibilityRole="link" onPress={() => open('swapdone', { swap: view.swap.id })} testID="chat-pin">
      <Press
        style={[styles.row, { gap: s.pickGap, paddingVertical: s.pickPaddingVertical, paddingHorizontal: s.pickPaddingHorizontal, marginBottom: s.xpinMarginBottom }]}
      >
        <View style={styles.duo}>
          <DuoCover book={view.given} />
          <DuoCover book={view.received} second />
        </View>
        <View style={styles.text}>
          <ThemedText textStyle="pickB">{t('swapChat.pin', { no: view.swap.no })}</ThemedText>
          <ThemedText textStyle="pickSmall" colour="pickSmallColor">
            {t('swapChat.pinPair', { given: view.given.title, received: view.received.title })}
          </ThemedText>
        </View>
        <Icon name="caret-right" size={s.xpinIconFontSize} colour="xpinIconColor" />
      </Press>
    </Pressable>
  );
}

/** `.xduo .cover{width:28px;height:42px}`, the second tucked 9 pt under the first and turned 5°. */
const DuoCover = memo(function DuoCover({ book, second = false }: { readonly book: PaperBook; readonly second?: boolean }) {
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(book.cover);
  const box = [
    { width: s.xduoCoverWidth, height: s.xduoCoverHeight, borderRadius: s.coverBorderRadius },
    second && { marginLeft: s.xduoCoverNextCoverMarginLeft, transform: [{ rotate: `${s.xduoCoverNextCoverRotate}deg` }] },
  ];
  return source !== undefined ? (
    <Image accessible={false} source={source} resizeMode="cover" style={[...box, { boxShadow: [...tokens.shadow.cover] }]} />
  ) : (
    <View style={[...box, { backgroundColor: book.spine.cloth }]} />
  );
});

interface ComposerProps {
  readonly swapId: string;
  readonly name: string;
  readonly open: boolean;
  readonly onMeet: () => void;
  readonly onError: (line: string | null) => void;
}

/** `.composer` (index.html:1452, app.css:742-746, 634-636). */
const Composer = memo(function Composer({ swapId, name, open, onMeet, onError }: ComposerProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const send = useSendChatMutation();
  const [text, setText] = useState('');
  const pending = useRef(false);
  const inputText = useNativeText('composerInput');

  const submit = async () => {
    const message = text.trim();
    if (!open || message === '' || pending.current) return;
    pending.current = true;
    onError(null);
    try {
      await send.mutateAsync({ swapId, text: message });
      setText('');
    } catch (reason) {
      onError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <FloatingBar kind="composer" testID="chat-composer">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('swapChat.proposeLabel')}
        accessibilityState={{ disabled: !open }}
        disabled={!open}
        onPress={onMeet}
        style={({ pressed }) => [
          styles.cal,
          { width: s.composerCalWidth, height: s.composerCalHeight, marginLeft: s.composerCalMarginLeft, borderRadius: s.composerCalWidth / 2 },
          pressed && { transform: [{ scale: s.composerCalActiveScale }] },
        ]}
        testID="chat-cal"
      >
        <Icon name="calendar-blank" size={tokens.text.composerCal.fontSize} colour="composerCalColor" />
      </Pressable>
      <TextInput
        value={text}
        onChangeText={setText}
        editable={open}
        maxLength={MESSAGE_MAX}
        placeholder={t('swapChat.placeholder')}
        placeholderTextColor={tokens.colour.composerInputPlaceholderColor}
        accessibilityLabel={t('swapChat.messageLabel', { name })}
        autoComplete="off"
        returnKeyType="send"
        onSubmitEditing={submit}
        maxFontSizeMultiplier={tokens.maxFontScale}
        style={[
          styles.input,
          inputText,
          { height: s.composerInputHeight, minWidth: s.composerInputMinWidth, color: tokens.colour.composerInputColor },
        ]}
        testID="chat-input"
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('swapChat.send')}
        accessibilityState={{ disabled: !open }}
        disabled={!open}
        onPress={submit}
        style={({ pressed }) => [pressed && { transform: [{ translateY: s.sendActiveTranslateY }] }]}
        testID="chat-send"
      >
        <ShadowView
          style={[
            styles.send,
            backgroundStyle(tokens.gradient.send),
            { width: s.sendWidth, height: s.sendHeight, borderRadius: s.sendWidth / 2, boxShadow: tokens.shadow.send },
          ]}
        >
          <Icon name="arrow-up" size={tokens.text.send.fontSize} colour="sendColor" />
        </ShadowView>
      </Pressable>
    </FloatingBar>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .xduo { display: flex }
  duo: { flexDirection: 'row' },
  // .composer .cal { flex: none; display: grid; place-items: center }
  cal: { flexGrow: 0, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  // .composer input { flex: 1; min-width: 0; border: 0; background: none }
  input: { flex: 1, borderWidth: 0, paddingVertical: 0 },
  // .send { flex: none; display: grid; place-items: center }
  send: { alignItems: 'center', justifyContent: 'center' },
});

function NoSwap() {
  const t = useCopy();
  return <NotFoundScreen line={t('notFound.noSwap')} />;
}
