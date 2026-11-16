/** The swap chat, Meet_Up proposals and meeting places (Requirements 60, 64). */
import type { MeetingPlace } from './clubs';
import type { ClockTime } from './common';
import type { MeetUp, PublicPlace, ReaderId, SwapId } from './exchange';
import type { ChatEntryId } from './ids';
import type { ReaderSummary } from './readers';
import type { Instant, ISODate } from './time';

/** `open` while it waits for an answer, `agreed`, or `past` once another time was asked or another Meet_Up set. */
export type ProposalState = 'open' | 'agreed' | 'past';

/** The system lines of a swap chat (60.2, 59.11, 60.15, 60.18). */
export type ChatSystemEvent =
  | { kind: 'intro' }
  | { kind: 'meetUpSet'; meetUp: MeetUp }
  | { kind: 'handedOver' }
  | { kind: 'closed' };

export type ChatEntry =
  | { kind: 'message'; id: ChatEntryId; from: ReaderId; text: string; at: Instant }
  | { kind: 'proposal'; id: ChatEntryId; from: ReaderId; meetUp: MeetUp; state: ProposalState; at: Instant }
  | { kind: 'system'; id: ChatEntryId; event: ChatSystemEvent; at: Instant };

export interface SwapChat {
  swapId: SwapId;
  with: ReaderSummary;
  entries: ChatEntry[];
  /** The other member's typing indicator (60.5). */
  typing: boolean;
  /** False once the swap is called off, the member blocked, or a week has passed since both handovers. */
  open: boolean;
}

/** "Send the proposal" from the Meet_Sheet (60.14). */
export interface MeetUpProposal {
  day: ISODate;
  time: ClockTime;
  place: PublicPlace;
  /** Save a searched place to the User's places ("Save to my places", 60.11). */
  saveToMyPlaces: boolean;
}

/** A Public_Place the User saved (64.1). */
export interface SavedPlace {
  place: PublicPlace;
  savedOn: ISODate;
}

/** A row of the Meet_Sheet's Place list and where it came from (60.10, 60.13). */
export type MeetPlaceOption =
  | { source: 'club'; place: MeetingPlace; clubName: string }
  | { source: 'saved'; place: PublicPlace }
  | { source: 'search'; place: PublicPlace };
