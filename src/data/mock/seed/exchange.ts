/**
 * Seed_Data: Swap_Requests, swap no. 0007 and its chat.
 *
 * Sources:
 * - Open requests: design/index.html lines 1241-1243 (#exchange "Offers": PixelPioneer asks for
 *   the User's Dracula, "6 days left"; the User asked Ishmael_at_sea for Kidnapped, "5 days left",
 *   and Marlow_reads for The Beetle, "2 days left") with design/app.js line 445 (`asked`) and
 *   lines 717-718 (`SHELVES[*].days`); PixelPioneer's request came "2 h ago" (#inbox, design/index.html line 412)
 *   with the note of design/index.html line 1356 (#swapoffer `.scrap`).
 * - Swap no. 0007: agreeing to PixelPioneer's request makes it (design/index.html lines 1383-1397,
 *   #swapdone "EXCHANGE SLIP · NO. 0007", agreed today, meet up "By 20 April"). The seed holds no
 *   agreed Swap; it holds the number and the chat that opens with it.
 * - The chat: design/index.html lines 1419-1423 (#swapchat: PixelPioneer at 14:02, the User at
 *   14:05, then PixelPioneer's proposal for Sunday 18 April, 15:00, at the Corner Café) and
 *   design/app.js line 501 (`REPLIES`).
 *
 * A request is open for 7 days (58), so "{d} days left" means it was made 7 − d days ago.
 */
import type { ChatRecord, ExchangeRecord, OpeningSwapRecord, SwapRequestRecord } from '../graph';
import {
    PAPER_MY_DRACULA,
    paperId,
    REQUEST_ISHMAEL_KIDNAPPED,
    REQUEST_MARLOW_BEETLE,
    REQUEST_PIXEL_DRACULA,
} from './ids';
import { PAPER_OWNERS, seedPaperBooks } from './paper';
import { CORNER_CAFE } from './places';
import { R, USER_ID } from './readers';
import { DAY, type SeedTime } from './seedTime';

/** A request open for 7 days with `daysLeft` days to go. */
const madeWithDaysLeft = (time: SeedTime, daysLeft: number) => time.now - (7 - daysLeft) * DAY;

export function seedSwapRequests(time: SeedTime): SwapRequestRecord[] {
  return [
    {
      id: REQUEST_PIXEL_DRACULA,
      from: R.pixel,
      to: USER_ID,
      book: PAPER_MY_DRACULA,
      madeAt: time.hoursAgo(2),
      // Night Shift is on chapter 6 of Dracula; the read-along has not started (UI review)
      message: 'Chapter 6 with Night Shift got me. I want this one on paper.',
    },
    {
      id: REQUEST_ISHMAEL_KIDNAPPED,
      from: USER_ID,
      to: R.ishmael,
      book: paperId(R.ishmael, 'kidnapped'),
      madeAt: madeWithDaysLeft(time, 5),
    },
    {
      id: REQUEST_MARLOW_BEETLE,
      from: USER_ID,
      to: R.marlow,
      book: paperId(R.marlow, 'beetle'),
      madeAt: madeWithDaysLeft(time, 2),
    },
  ];
}

/**
 * The opening of swap no. 0007's chat. The Prototype's board shows it at 14:02 and 14:05; the
 * entries keep those three minutes between them and start when the Swap is agreed. The proposal
 * is for the Sunday after the agreement (18 April when agreed on the Demo_Date), the day Night
 * Shift meets.
 */
export const SWAP_0007: OpeningSwapRecord = {
  requestId: REQUEST_PIXEL_DRACULA,
  no: '0007',
  entries: [
    { kind: 'message', from: R.pixel, text: "Deal! I'm at Night Shift on Sunday. Could you bring it then?", afterMin: 0 },
    { kind: 'message', from: USER_ID, text: 'Sunday works. Before or after the meeting?', afterMin: 3 },
    {
      kind: 'proposal',
      from: R.pixel,
      weekday: 0,
      time: '15:00',
      place: { ...CORNER_CAFE },
      note: 'Corner Café, before Night Shift',
      afterMin: 3,
    },
  ],
};

/** design/app.js line 501. */
export const REPLIES: readonly string[] = ['See you then.', 'I will wrap it up, the spine is fragile.', 'Deal.'];
/** The other member's reply on agreeing to the User's proposal (design/app.js line 530). */
export const AGREE_REPLY = 'Works for me. See you there.';
/** The User's message on "Another time" (design/app.js line 520). */
export const ANOTHER_TIME_MESSAGE = 'That time does not work for me. I will suggest another.';
/** The other member types for 1.5 s before an answer (design/app.js line 505, 60.5, 60.14). */
export const TYPING_MS = 1500;

export function seedExchange(time: SeedTime): ExchangeRecord {
  return {
    paperBooks: seedPaperBooks(time),
    requests: seedSwapRequests(time),
    swaps: [],
    nextSwapNo: 7,
    owners: PAPER_OWNERS.map((o) => ({ ...o })),
    openings: [{ ...SWAP_0007, entries: SWAP_0007.entries.map((e) => ({ ...e })) }],
  };
}

export function seedChat(): ChatRecord {
  return { chats: [], replies: [...REPLIES], repliesSent: 0, pending: [] };
}
