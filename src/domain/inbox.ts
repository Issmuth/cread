/** The inbox (Requirements 30, 58.13). */
import type { BookId } from './bundledBook';
import type { RequestId, SwapId } from './exchange';
import type { CheckpointId, ClubId, FriendRequestId, InboxItemId, RaceId } from './ids';
import type { ReaderSummary } from './readers';
import type { Instant } from './time';

/** A run of an Inbox_Item's message; the reader, league place or book it reports is bold (30.1). */
export interface MessagePart {
  text: string;
  bold?: boolean;
}
export type MessageParts = MessagePart[];

/** The kinds of the seeded Inbox_Items (30.2). The news kinds have no sender and show a row icon. */
export type InboxKind =
  | 'checkpoint'
  | 'nudge'
  | 'swap_request'
  | 'race_invite'
  | 'friend_request'
  | 'request_lapsed'
  | 'league_move'
  | 'streak_claps'
  | 'club_notes';

/** The screen an Inbox_Item opens, with its subject. */
export type InboxTarget =
  | { screen: 'checkpoint'; checkpointId: CheckpointId }
  | { screen: 'reader'; bookId: BookId }
  | { screen: 'swapOffer'; requestId: RequestId }
  | { screen: 'swapDone'; swapId: SwapId }
  | { screen: 'exchange' }
  | { screen: 'league' }
  | { screen: 'streak' }
  | { screen: 'club'; clubId: ClubId };

/**
 * An Inbox_Item's one action (30.1): a link, drawn as a small coal button or a caret icon button, or one of the
 * actions answered in place (30.3 to 30.5, 30.9). An answered swap request opens the Swap_Done_Screen when agreed
 * and the Exchange_Screen when declined.
 */
export type InboxAction =
  | { kind: 'open'; style: 'button' | 'icon'; to: InboxTarget }
  | { kind: 'joinRace'; raceId: RaceId; joined: boolean }
  | { kind: 'answerFriend'; requestId: FriendRequestId; answer?: 'accepted' | 'declined' }
  | { kind: 'answerSwap'; requestId: RequestId; outcome?: { agreed: SwapId } | { declined: true } };

/** An Inbox_Item: from an Other_Reader (or none, for news), its message, detail, time, read state and action. */
export interface InboxItem {
  id: InboxItemId;
  from?: ReaderSummary;
  kind: InboxKind;
  message: MessageParts;
  detail?: string;
  createdAt: Instant;
  read: boolean;
  action: InboxAction;
}
