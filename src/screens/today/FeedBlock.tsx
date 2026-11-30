/**
 * The "Friends" block (index.html:290-296, app.css:126-131, Requirements 27.7, 27.10, 27.12, 27.13):
 * the 3 newest Feed_Items, newest first, each with the reader's avatar, bold name and event, the detail
 * line and the kudos button. Kudos change at once; a rejected change returns the button to its state
 * before the press and shows the Copy_Table error line under the item, announced, until the next
 * kudos press or until the Today_Screen is left.
 *
 *   .feed li{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;padding:12px 0}
 *   .feed li+li{border-top:1px solid rgba(var(--ink-rgb),.16)}  .feed small{display:block;margin-top:2px}
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { memo, useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { BlockHead, Button, FieldHint } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { errorCopy, useCopy } from '@/copy';
import type { FeedItem } from '@/domain';
import { feedWhen } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { errorCodeOf, kudosFailedOn, useBook, useFeed, useFeedKudosMutation } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { ClapButton } from './ClapButton';
import { useAvatarPicture } from './parts/readerPicture';

/** "the 3 newest Feed_Items" (27.12). */
const FEED_LIMIT = 3;

interface FeedRowProps {
  readonly item: FeedItem;
  readonly first: boolean;
  readonly error: string | null;
  readonly onClap: () => void;
}

function useEventText(item: FeedItem): string {
  const t = useCopy();
  const { event } = item;
  const book = useBook(event.kind === 'finishedPart' ? event.bookId : '', { enabled: event.kind === 'finishedPart' });
  if (event.kind === 'finishedPart') return t('today.feedFinishedPart', { part: event.part, title: book.data?.title ?? '' });
  if (event.kind === 'streak') return t('today.feedStreak', { days: event.days });
  return t('today.feedRereading', { page: event.checkpointPage });
}

const FeedRow = memo(function FeedRow({ item, first, error, onClap }: FeedRowProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useAvatarPicture();
  const now = useNow();
  const event = useEventText(item);
  const when = feedWhen(item.at, item.pagesToday, now);
  const detail =
    when.kind === 'pagesToday'
      ? t('today.feedPagesToday', { n: when.pages, ago: when.ago })
      : when.kind === 'thisMorning'
        ? t('today.feedThisMorning')
        : when.ago;
  return (
    <View
      testID={`feed-${item.id}`}
      style={[
        { paddingVertical: s.feedLiPaddingVertical },
        !first && { borderTopWidth: s.feedLiNextLiBorderTopWidth, borderTopColor: tokens.colour.feedLiNextLiBorderTopColor },
      ]}
    >
      <View style={[styles.row, { gap: s.feedLiGap }]}>
        <Avatar picture={picture(item.from.avatar)} />
        <View style={styles.text}>
          <ThemedText textStyle="feedP">
            <ThemedText textStyle="feedPB">{item.from.name}</ThemedText>
            {event}
          </ThemedText>
          <ThemedText textStyle="feedSmall" colour="feedSmallColor" style={{ marginTop: s.feedSmallMarginTop }}>
            {detail}
          </ThemedText>
        </View>
        <ClapButton kudos={item.kudos} onPress={onClap} testID={`clap-${item.id}`} />
      </View>
      {error !== null ? <FieldHint text={error} tone="bad" testID={`feed-${item.id}-error`} /> : null}
    </View>
  );
});

function FeedList({ items }: { readonly items: readonly FeedItem[] }) {
  const t = useCopy();
  const open = useOpen();
  const kudos = useFeedKudosMutation();
  const focused = useScreenFocused();
  const failedOn = kudosFailedOn(kudos);
  const error = failedOn === null ? null : t(errorCopy(errorCodeOf(kudos.error), 'kudos'));
  const { reset } = kudos;
  const s = useTokens().size;

  useEffect(() => {
    if (error !== null) AccessibilityInfo.announceForAccessibility(error);
  }, [error]);
  // the line lasts until the Today_Screen is left (27.13)
  useEffect(() => {
    if (!focused) reset();
  }, [focused, reset]);

  const newest = [...items].sort((a, b) => b.at - a.at).slice(0, FEED_LIMIT);
  // a reader with no friends yet: what will show here, and where to find them
  if (newest.length === 0)
    return (
      <EmptyNote icon="hands-clapping" title={t('empty.feedTitle')} text={t('empty.feed')} testID="feed-empty">
        <Button variant="ghost" icon="magnifying-glass" label={t('find.title')} onPress={() => open('find')} testID="feed-empty-find" />
      </EmptyNote>
    );
  return (
    <View style={{ padding: s.feedPadding }}>
      {newest.map((item, i) => (
        <FeedRow
          key={item.id}
          item={item}
          first={i === 0}
          error={failedOn === item.id ? error : null}
          onClap={() => kudos.mutate({ id: item.id, given: !item.kudos.given })}
        />
      ))}
    </View>
  );
}

export const FeedBlock = memo(function FeedBlock() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const feed = useFeed(FEED_LIMIT);
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="today-feed">
      <BlockHead title={t('today.friendsTitle')} action={{ label: t('today.openClub'), onPress: () => open('club') }} />
      <QuerySection query={feed} placeholderHeight={3 * s.clapHeight}>
        {(items) => <FeedList items={items} />}
      </QuerySection>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
