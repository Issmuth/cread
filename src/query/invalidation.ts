/**
 * The mutation-to-keys table (74.7). Every mutation hook names its entry and `invalidateAfter` applies
 * it in the hook's one `onSuccess`, so cross-screen consistency (Requirement 75) is this data table
 * rather than calls scattered over screens. Keys are area roots (or narrower keys) and match every
 * query under them.
 */
import type { QueryClient, QueryKey } from '@tanstack/react-query';

import { EVERY_AREA, keys } from './keys';

const k = keys;

/**
 * Lists that show a reader (the User or an Other_Reader) by name and face: a new face (75.1) or a
 * block (75.7) shows in every one of them.
 */
const READER_LISTS: readonly QueryKey[] = [
  k.friend.all,
  k.feed.all,
  k.race.all,
  k.league.all,
  k.club.all,
  k.note.all,
  k.exchange.all,
  k.swap.all,
  k.chat.all,
  k.inbox.all,
  k.reading.all,
];

/** Pages read: Today, Streak, Quests, Races, Book and Library screens (75.6), and the profile totals. */
const READING_PROGRESS: readonly QueryKey[] = [
  k.reading.all,
  k.shelf.all,
  k.catalogue.all,
  k.streak.all,
  k.quest.all,
  k.race.all,
  k.checkpoint.all,
  k.league.all,
  k.profile.all,
  k.seal.all,
];

/** The Paper_Shelf: Exchange, Library paper bookcase and plate, Their_Shelf "In return", Friend paper row (75.2). */
const PAPER_SHELF: readonly QueryKey[] = [k.exchange.all, k.shelf.all, k.friend.all, k.profile.all];

/** Swap_Requests: Exchange offers and count, Their_Shelf ask button and pips, Inbox (75.3). */
const SWAP_REQUESTS: readonly QueryKey[] = [k.exchange.all, k.inbox.all];

/**
 * Swaps, Meet_Ups and handovers: Swap_Done, Swap_Chat, Exchange, Inbox (75.4); a handover or answer
 * also moves books between Paper_Shelves (75.2).
 */
const SWAPS: readonly QueryKey[] = [...PAPER_SHELF, k.swap.all, k.chat.all, k.inbox.all, k.seal.all];

/** Club membership: the Club_Sheet list and the Club_Screen (75.5), club places and club notes. */
/** Joining a club also puts its book on the Reading shelf (UI review). */
const CLUBS: readonly QueryKey[] = [k.club.all, k.place.all, k.note.all, k.profile.all, k.shelf.all, k.reading.all];

/** Words saved or rated: the word list, the profile's "words due today" and word quests. */
const WORDS: readonly QueryKey[] = [k.word.all, k.profile.all, k.quest.all];

/** Races joined or started: Races, Today's race block, checkpoints of the race and the inbox. */
const RACES: readonly QueryKey[] = [k.race.all, k.reading.all, k.checkpoint.all, k.inbox.all];

const table = {
  // auth: a new or ended session changes every query
  'auth.signUp': EVERY_AREA,
  'auth.logIn': EVERY_AREA,
  'auth.signInWithProvider': EVERY_AREA,
  'auth.requestPasswordReset': [],
  'auth.requestSignInLink': [],
  'auth.updateAccount': [k.auth.all, k.settings.all, k.profile.all],
  'auth.requestExport': [],
  'auth.deleteAccount': EVERY_AREA,
  // profile: the User's face and name (75.1)
  'profile.saveCard': [k.profile.all, ...READER_LISTS],
  'profile.finishOnboarding': [],
  // shelf
  'shelf.addToReading': [k.shelf.all, k.reading.all, k.catalogue.all],
  'shelf.addToUpNext': [k.shelf.all, k.reading.all, k.catalogue.all],
  'shelf.removeFromUpNext': [k.shelf.all, k.reading.all, k.catalogue.all],
  'shelf.markFinished': READING_PROGRESS,
  // reading (75.6)
  'reading.recordPageTurn': READING_PROGRESS,
  'reading.savePosition': [k.reading.all],
  'reading.setDailyParts': [k.reading.all],
  // streak
  'streak.spendFreeze': [k.streak.all, k.reading.all, k.quest.all, k.profile.all],
  'streak.buyFreeze': [k.streak.all, k.reading.all, k.quest.all, k.league.all, k.profile.all],
  // quest
  'quest.markHuntLineFound': [k.quest.all, k.league.all, k.profile.all],
  // inbox
  'inbox.markRead': [k.inbox.all],
  // checkpoints: an answer moves the race and adds XP
  'checkpoint.answer': [...READING_PROGRESS, k.inbox.all],
  'checkpoint.verify': [],
  'checkpoint.set': [k.checkpoint.all, k.race.all, k.quest.all, k.league.all, k.inbox.all],
  // races
  'race.create': RACES,
  'race.join': RACES,
  'race.decline': RACES,
  'league.dismissWeekResult': [k.league.all],
  // clubs (75.5)
  'club.join': CLUBS,
  'club.leave': CLUBS,
  'club.create': CLUBS,
  'club.setNotifyNewNotes': [k.club.all],
  'club.joinReadAlong': CLUBS,
  'club.markEntryRead': [k.club.all],
  // friends; a block or unblock shows on the Account_Screen and every list of that reader (75.7)
  'friend.answerRequest': [k.profile.all, ...READER_LISTS],
  'friend.sendRequest': [k.friend.all],
  'friend.remove': [k.profile.all, ...READER_LISTS],
  'friend.report': [k.friend.all],
  'friend.block': [k.profile.all, ...READER_LISTS],
  'friend.unblock': [k.profile.all, ...READER_LISTS],
  'friend.createInviteLink': [],
  // feed; kudos are also changed optimistically (27.7)
  'feed.setKudos': [k.feed.all],
  'feed.nudge': [k.feed.all, k.friend.all, k.inbox.all],
  // notes
  // a last-page note turns the Finished_Screen's link into "Note left"
  'note.add': [k.note.all, k.club.all, k.quest.all, k.reading.all],
  'note.setKudos': [k.note.all],
  // words
  'word.save': WORDS,
  'word.remove': WORDS,
  'word.rate': WORDS,
  // exchange: the Paper_Shelf (75.2), Swap_Requests (75.3), Swaps and handovers (75.4)
  'exchange.addPaperBook': PAPER_SHELF,
  'exchange.updatePaperBook': PAPER_SHELF,
  'exchange.removePaperBook': PAPER_SHELF,
  'exchange.ask': SWAP_REQUESTS,
  'exchange.withdraw': SWAP_REQUESTS,
  'exchange.answer': SWAPS,
  'exchange.recordHandover': SWAPS,
  'swap.callOff': SWAPS,
  // swap chat and Meet_Ups (75.4)
  'chat.send': [k.chat.all, k.swap.all, k.inbox.all],
  'chat.propose': SWAPS,
  'chat.agree': SWAPS,
  'chat.declineProposal': SWAPS,
  // places
  'place.save': [k.place.all, k.chat.all],
  'place.remove': [k.place.all, k.chat.all],
  // settings
  'settings.setPrivacy': [k.settings.all],
  'settings.setNotification': [k.settings.all],
} satisfies Record<string, readonly QueryKey[]>;

export type MutationName = keyof typeof table;

export const INVALIDATES: Readonly<Record<MutationName, readonly QueryKey[]>> = table;

export const MUTATION_NAMES = Object.keys(table) as MutationName[];

/** Invalidates every query the mutation changes; active queries refetch before this resolves. */
/**
 * Mutations a reader sends on every page turn. Refetching all they touch after each one sent about
 * 19 requests a turn, as Today and the screens under the Reader_Screen stay mounted, and brisk
 * reading met the server's per-reader limit (found on a device: the Finished_Screen's summary was
 * refused with 429). Their queries are marked stale at once, so a screen opened later reads fresh
 * data, and the shown ones refetch together once the turns pause for `COALESCE_MS`.
 */
const COALESCED: ReadonlySet<MutationName> = new Set<MutationName>(['reading.recordPageTurn', 'reading.savePosition']);
export const COALESCE_MS = 2000;

interface Pending {
  readonly keys: Map<string, QueryKey>;
  timer: ReturnType<typeof setTimeout> | null;
}
const pendingByClient = new WeakMap<QueryClient, Pending>();

function coalesce(client: QueryClient, queryKeys: readonly QueryKey[]): void {
  let pending = pendingByClient.get(client);
  if (pending === undefined) {
    pending = { keys: new Map(), timer: null };
    pendingByClient.set(client, pending);
  }
  for (const queryKey of queryKeys) pending.keys.set(JSON.stringify(queryKey), queryKey);
  if (pending.timer !== null) clearTimeout(pending.timer);
  const due = pending;
  due.timer = setTimeout(() => {
    const keysNow = [...due.keys.values()];
    due.keys.clear();
    due.timer = null;
    for (const queryKey of keysNow) void client.refetchQueries({ queryKey, type: 'active', stale: true });
  }, COALESCE_MS);
}

export async function invalidateAfter(client: QueryClient, name: MutationName): Promise<void> {
  if (COALESCED.has(name)) {
    await Promise.all(INVALIDATES[name].map((queryKey) => client.invalidateQueries({ queryKey, refetchType: 'none' })));
    coalesce(client, INVALIDATES[name]);
    return;
  }
  await Promise.all(INVALIDATES[name].map((queryKey) => client.invalidateQueries({ queryKey })));
}
