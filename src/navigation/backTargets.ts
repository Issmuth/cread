/**
 * The Back target of each screen, from the "Back → #target" rows of `design/flows.md` (16.9).
 *
 * Pure: no React or React Native import. A Back control, the iOS edge swipe or the Android back
 * button returns to the previous screen in the Navigation_History when there is one (16.8); this
 * table is used only when there is none, for example on a screen opened from the Screen_Gallery.
 * Only rows labelled exactly "Back" count: "Back to the page" on the Checkpoint_Screen is a
 * Flow_Map_Control with its own target (17.1), not a Back control.
 *
 * The 12 screens with no "Back" row (Welcome, Today, Lapsed, Library, Reader, Reader_Menu, Aids,
 * Checkpoint, Chapter_Done, Finished, Races and Club) are absent; their Android back fallbacks
 * (16.13) are a separate table.
 */
import type { ScreenId } from './screens';

export const BACK_TARGET = {
  signup: 'welcome', // 02 Sign up
  login: 'welcome', // 03 Log in
  card: 'signup', // 04 Reader card
  goal: 'card', // 05 Daily goal
  comfort: 'goal', // 06 Reading comfort
  room: 'comfort', // 07 Reading room
  reminder: 'room', // 08 Reminder
  firstbook: 'reminder', // 09 First book
  streak: 'today', // 11 Streak
  quests: 'today', // 13 Quests
  inbox: 'today', // 14 Inbox
  shelf: 'library', // 16 Whole shelf
  drawer: 'library', // 17 Catalogue drawer
  book: 'library', // 18 Book page
  booksearch: 'menu', // 21 Search the book
  contents: 'menu', // 22 Contents
  write: 'race', // 25 Write a checkpoint
  words: 'profile', // 28 Word review
  newrace: 'race', // 30 Start a race
  raceend: 'race', // 31 Race result
  league: 'race', // 32 League
  note: 'club', // 34 Margin note
  members: 'club', // 35 Club members
  find: 'club', // 36 Find readers
  newclub: 'find', // 37 Start a club
  readalong: 'today', // 38 Read-along
  friend: 'club', // 39 Friend profile
  exchange: 'library', // 40 Exchange
  addpaper: 'exchange', // 41 Add a paper book
  addown: 'addpaper', // 42 A book of your own
  theirshelf: 'exchange', // 43 Their shelf
  swapoffer: 'exchange', // 44 An offer
  swapdone: 'exchange', // 45 Swap agreed
  swapchat: 'swapdone', // 46 Swap chat
  profile: 'today', // 47 Your card
  friends: 'profile', // 48 Friends
  seals: 'profile', // 49 Wax seals
  settings: 'profile', // 50 Settings
  places: 'settings', // 51 Meet-up places
  account: 'settings', // 52 Account
} as const satisfies Partial<Readonly<Record<ScreenId, ScreenId>>>;

/** The screens whose Flow_Map entry has a "Back" row. */
export type BackScreenId = keyof typeof BACK_TARGET;

/** The Flow_Map Back target of `id`, or `null` when its Flow_Map entry has no "Back" row. */
export function backTargetOf(id: ScreenId): ScreenId | null {
  return (BACK_TARGET as Partial<Readonly<Record<ScreenId, ScreenId>>>)[id] ?? null;
}
