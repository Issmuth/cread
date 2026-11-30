/**
 * Inbox_Screen (14, `#inbox`, index.html:404-423, app.css:382-391, Requirement 30): the header and one
 * `.row` per Inbox_Item, newest first: the sender's avatar or the news item's row icon, the message
 * with its bold reader, place or title, the time line and the item's one action.
 *
 * UI review: an unread row carries a dot until it is tapped or its action is used; only then is it
 * marked read, so a reader who leaves halfway still sees which rows were new.
 */
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { RowIcon } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import type { IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import { useOpen } from '@/navigation';
import type { InboxItem, InboxKind } from '@/domain';
import { relativeTime } from '@/engines/format';
import { lowerFirst } from '@/engines/progressViews';
import { useInbox, useMarkInboxReadMutation } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { useAvatarPicture } from '../today/parts/readerPicture';
import { go, InboxAction } from './InboxAction';

/** The row icons of the news items (index.html:417-419). */
const NEWS_ICONS: Partial<Readonly<Record<InboxKind, IconName>>> = {
  league_move: 'ranking',
  streak_claps: 'hands-clapping',
  club_notes: 'lock-simple',
};

function InboxRow({ item, first, onRead }: { readonly item: InboxItem; readonly first: boolean; readonly onRead: (id: InboxItem['id']) => void }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useAvatarPicture();
  const now = useNow();
  const ago = relativeTime(item.createdAt, now);
  const icon = NEWS_ICONS[item.kind];
  const open = useOpen();
  const read = () => {
    if (!item.read) onRead(item.id);
  };
  // a row that ends in an arrow goes where the arrow goes; a row with a button only counts as read (device check)
  const press = () => {
    read();
    if (item.action.kind === 'open') go(open, item.action.to);
  };
  return (
    <Pressable
      onPress={press}
      accessibilityRole="button"
      accessibilityState={{ selected: !item.read }}
      testID={`inbox-${item.id}`}
      style={[
        styles.row,
        { gap: s.rowGap, minHeight: s.rowMinHeight, paddingVertical: s.rowPaddingVertical },
        !first && { borderTopWidth: s.rowNextRowBorderTopWidth, borderTopColor: tokens.colour.rowNextRowBorderTopColor },
      ]}
    >
      <View style={{ width: s.rowicWidth }}>
        {!item.read ? (
          <View
            pointerEvents="none"
            testID={`inbox-${item.id}-unread`}
            style={[
              styles.dot,
              {
                width: s.dotAfterWidth,
                height: s.dotAfterHeight,
                borderRadius: s.dotAfterWidth / 2,
                left: -s.dotAfterWidth - 4,
                backgroundColor: tokens.colour.dotAfterBackground,
              },
            ]}
          />
        ) : null}
        {icon !== undefined ? (
          <RowIcon icon={icon} />
        ) : item.from !== undefined ? (
          <Avatar picture={picture(item.from.avatar)} />
        ) : null}
      </View>
      <View style={styles.text}>
        <ThemedText textStyle="rowP">
          {item.message.map((part, i) => (
            <ThemedText key={i} textStyle={part.bold === true ? 'rowPB' : 'rowP'}>
              {part.text}
            </ThemedText>
          ))}
        </ThemedText>
        <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: s.rowSmallMarginTop }}>
          {item.detail === undefined ? ago : t('inbox.time', { detail: item.detail, ago: lowerFirst(ago) })}
        </ThemedText>
      </View>
      <InboxAction action={item.action} onUse={read} testID={`inbox-${item.id}-action`} />
    </Pressable>
  );
}

function InboxList({ items }: { readonly items: readonly InboxItem[] }) {
  const t = useCopy();
  const { mutate } = useMarkInboxReadMutation();
  const onRead = useCallback((id: InboxItem['id']) => mutate([id]), [mutate]);
  // newest first; `sort` is stable, so items made at the same moment keep the repository's order
  const rows = [...items].sort((a, b) => b.createdAt - a.createdAt);
  if (rows.length === 0) return <EmptyNote icon="bell" title={t('empty.inboxTitle')} text={t('empty.inbox')} testID="inbox-empty" />;
  return (
    <View testID="inbox-rows">
      {rows.map((item, i) => (
        <InboxRow key={item.id} item={item} first={i === 0} onRead={onRead} />
      ))}
    </View>
  );
}

export function InboxScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const inbox = useInbox();
  return (
    <CreadScreen refreshable testID="screen-inbox" spooky="inbox">
      <Nav2 screen="inbox" title={t('inbox.title')} />
      <QuerySection query={inbox} placeholderHeight={3 * s.rowMinHeight}>
        {(items) => <InboxList items={items} />}
      </QuerySection>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // grid-template-columns: 36px 1fr auto; align-items: center
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // the unread dot sits in the gutter left of the avatar, centred on the row
  dot: { position: 'absolute', top: '50%', marginTop: -4 },
});
