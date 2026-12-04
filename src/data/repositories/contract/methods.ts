/**
 * The method names of every Repository_Layer interface at run time. Each table is typed as a record over
 * the interface's keys, so `npx tsc --noEmit` fails when a method is added to or removed from an
 * interface without this list following.
 */
import type { RepoName, Repositories } from '../index';

type MethodTable<R> = Readonly<Record<keyof R, true>>;

export const REPO_METHODS: { readonly [K in RepoName]: MethodTable<Repositories[K]> } = {
  auth: {
    signUp: true,
    logIn: true,
    signInWithProvider: true,
    requestPasswordReset: true,
    requestSignInLink: true,
    updateAccount: true,
    accountEmail: true,
    requestExport: true,
    deletionSummary: true,
    deleteAccount: true,
  },
  profile: { checkName: true, saveCard: true, getCard: true, getMyProfile: true, finishOnboarding: true },
  catalogue: {
    getBook: true,
    getBooks: true,
    getBookDetail: true,
    firstBookOptions: true,
    featured: true,
    drawer: true,
    search: true,
    bestMatch: true,
    listAll: true,
  },
  shelf: { getLibrary: true, addToReading: true, addToUpNext: true, removeFromUpNext: true, markFinished: true },
  reading: {
    recordPageTurn: true,
    savePosition: true,
    getState: true,
    listStates: true,
    todaySummary: true,
    friendsInBook: true,
    chapterDone: true,
    finishedSummary: true,
    setDailyParts: true,
    dailyPart: true,
  },
  streak: { getStreak: true, spendFreeze: true, buyFreeze: true, friendStreak: true },
  quest: { getBoard: true, markHuntLineFound: true },
  inbox: { list: true, unreadCount: true, markRead: true },
  race: { list: true, get: true, create: true, join: true, decline: true, result: true },
  checkpoint: { get: true, forBook: true, answer: true, passages: true, draft: true, verify: true, set: true },
  league: { getStanding: true, getLeague: true, dismissWeekResult: true },
  note: { forBook: true, add: true, setKudos: true },
  word: { dictionary: true, lookup: true, listSaved: true, save: true, remove: true, rate: true },
  club: {
    listMine: true,
    get: true,
    listOpen: true,
    join: true,
    leave: true,
    create: true,
    setNotifyNewNotes: true,
    getReadAlong: true,
    nextReadAlong: true,
    joinReadAlong: true,
    markEntryRead: true,
    mates: true,
  },
  friend: {
    list: true,
    requests: true,
    answerRequest: true,
    profile: true,
    suggestions: true,
    searchReaders: true,
    sendRequest: true,
    remove: true,
    report: true,
    block: true,
    unblock: true,
    blocked: true,
    createInviteLink: true,
  },
  feed: { list: true, setKudos: true, nudge: true },
  exchange: {
    myShelf: true,
    addPaperBook: true,
    updatePaperBook: true,
    removePaperBook: true,
    shelvesToBrowse: true,
    theirShelf: true,
    incoming: true,
    outgoing: true,
    getRequest: true,
    ask: true,
    withdraw: true,
    answer: true,
    recordHandover: true,
  },
  swap: { list: true, get: true, callOff: true },
  chat: { get: true, send: true, propose: true, agree: true, declineProposal: true, meetPlaces: true },
  place: { search: true, saved: true, save: true, remove: true, clubPlaces: true },
  seal: { list: true },
  settings: { get: true, setPrivacy: true, setNotification: true },
};

/** The interface name of each registry entry, e.g. `auth` is `AuthRepo`. */
export const REPO_INTERFACE_NAMES: { readonly [K in RepoName]: string } = {
  auth: 'AuthRepo',
  profile: 'ProfileRepo',
  catalogue: 'CatalogueRepo',
  shelf: 'ShelfRepo',
  reading: 'ReadingRepo',
  streak: 'StreakRepo',
  quest: 'QuestRepo',
  inbox: 'InboxRepo',
  race: 'RaceRepo',
  checkpoint: 'CheckpointRepo',
  league: 'LeagueRepo',
  note: 'NoteRepo',
  word: 'WordRepo',
  club: 'ClubRepo',
  friend: 'FriendRepo',
  feed: 'FeedRepo',
  exchange: 'ExchangeRepo',
  swap: 'SwapRepo',
  chat: 'ChatRepo',
  place: 'PlaceRepo',
  seal: 'SealRepo',
  settings: 'SettingsRepo',
};

export const REPO_NAMES = Object.keys(REPO_METHODS) as RepoName[];

export function repoMethodNames(name: RepoName): string[] {
  return Object.keys(REPO_METHODS[name]);
}

/** The interface's methods that `repo` lacks as functions, own or inherited. */
export function missingMethods(name: RepoName, repo: object): string[] {
  return repoMethodNames(name).filter((method) => typeof Reflect.get(repo, method) !== 'function');
}
