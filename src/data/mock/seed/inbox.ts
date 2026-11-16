/**
 * Seed_Data: the nine Inbox_Items.
 *
 * Source: design/index.html lines 411-419 (#inbox), in the order of Requirement 30.2 (newest
 * first). The checkpoint, nudge and swap request are unread and the other six read (30.8).
 * Ages are offsets from the Mock_Clock (77.4): "10 min ago", "1 h ago", "2 h ago", "3 h ago"
 * (the race invite and the friend request at the same moment, in this order), three items of
 * yesterday at least 24 hours old, and "2 days ago".
 */
import type { InboxItem } from '@/domain';
import type { ReaderRecord } from '../graph';
import {
    CHECKPOINT_IRIS_CRIME_120,
    CLUB_NIGHT_SHIFT,
    FRIEND_REQUEST_CLERVAL,
    RACE_PRIDE_INVITE,
    REQUEST_PIXEL_DRACULA,
} from './ids';
import { R, summary } from './readers';
import { DAY, MINUTE, type SeedTime } from './seedTime';

export function seedInbox(time: SeedTime, readers: readonly ReaderRecord[]): InboxItem[] {
  const iris = summary(readers, R.iris);
  const pixel = summary(readers, R.pixel);
  const clerval = summary(readers, R.clerval);
  const threeHours = time.hoursAgo(3);
  const yesterday = (minutes: number) => time.now - DAY - minutes * MINUTE;
  return [
    {
      id: 'inbox-checkpoint-iris',
      from: iris,
      kind: 'checkpoint',
      message: [{ text: 'Irisftw', bold: true }, { text: ' set a checkpoint for you at page 120.' }],
      createdAt: time.minutesAgo(10),
      read: false,
      action: { kind: 'open', style: 'button', to: { screen: 'checkpoint', checkpointId: CHECKPOINT_IRIS_CRIME_120 } },
    },
    {
      id: 'inbox-nudge-pixel',
      from: pixel,
      kind: 'nudge',
      message: [{ text: 'PixelPioneer', bold: true }, { text: ' nudged you: "Chapter 6 tonight?"' }],
      createdAt: time.hoursAgo(1),
      read: false,
      action: { kind: 'open', style: 'button', to: { screen: 'reader', bookId: 'dracula' } },
    },
    {
      id: 'inbox-swap-pixel',
      from: pixel,
      kind: 'swap_request',
      message: [{ text: 'PixelPioneer', bold: true }, { text: ' asks to swap for your paper Dracula.' }],
      createdAt: time.hoursAgo(2),
      read: false,
      action: { kind: 'answerSwap', requestId: REQUEST_PIXEL_DRACULA },
    },
    {
      id: 'inbox-race-iris',
      from: iris,
      kind: 'race_invite',
      message: [{ text: 'Irisftw', bold: true }, { text: ' invites you to race Pride and Prejudice.' }],
      detail: '4 weeks, even start',
      createdAt: threeHours,
      read: true,
      action: { kind: 'joinRace', raceId: RACE_PRIDE_INVITE, joined: false },
    },
    {
      id: 'inbox-friend-clerval',
      from: clerval,
      kind: 'friend_request',
      message: [{ text: 'Clerval', bold: true }, { text: ' wants to be friends.' }],
      createdAt: threeHours,
      read: true,
      action: { kind: 'answerFriend', requestId: FRIEND_REQUEST_CLERVAL },
    },
    {
      id: 'inbox-lapsed-clerval',
      from: clerval,
      kind: 'request_lapsed',
      message: [
        { text: 'Clerval', bold: true },
        { text: ' did not answer your request for Heart of Darkness in 7 days.' },
      ],
      detail: 'Your request place is free again',
      createdAt: yesterday(10),
      read: true,
      action: { kind: 'open', style: 'icon', to: { screen: 'exchange' } },
    },
    {
      id: 'inbox-league-move',
      kind: 'league_move',
      message: [{ text: 'You moved up to ' }, { text: '7th', bold: true }, { text: ' in Cloth League.' }],
      createdAt: yesterday(20),
      read: true,
      action: { kind: 'open', style: 'icon', to: { screen: 'league' } },
    },
    {
      id: 'inbox-streak-claps',
      kind: 'streak_claps',
      message: [{ text: 'Irisftw', bold: true }, { text: ' and 2 others clapped for your 14-day streak.' }],
      createdAt: yesterday(30),
      read: true,
      action: { kind: 'open', style: 'icon', to: { screen: 'streak' } },
    },
    {
      id: 'inbox-club-notes',
      kind: 'club_notes',
      message: [{ text: '5 club notes wait in chapter 7 of ' }, { text: 'Dracula', bold: true }, { text: '.' }],
      createdAt: time.now - 2 * DAY,
      read: true,
      action: { kind: 'open', style: 'icon', to: { screen: 'club', clubId: CLUB_NIGHT_SHIFT } },
    },
  ];
}
