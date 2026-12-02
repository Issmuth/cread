/**
 * The Seed_Data facts the contract cases start from (backend Requirement 35.1). The Mock_Backend's seed
 * holds them, and the backend's Demo_Seed must reproduce them, so every case reads the same world on
 * both. Kept as plain values: the cases must not import the Mock_Backend, which the backend does not
 * vendor.
 */
export const SEED = {
  account: {
    email: 'corvid@mail.example',
    password: 'ravenquill9',
    name: 'corvid_reads',
    readerNo: 4217,
    memberSince: '2027-03-30',
  },
  today: '2027-04-13',
  league: { rank: 7, size: 30 },
  streak: { current: 14, freezes: 2, xpBalance: 388 },
  library: {
    reading: ['crime', 'mummy', 'pride', 'dracula'],
    finishedCount: 5,
    upNextDay: ['janeeyre', 'sherlock', 'treasure', 'olivertwist', 'willows', 'scarlet', 'emma', 'littlewomen'],
  },
  books: { bundled: 'crime', crimePages: 430, notOnAnyShelf: 'annakarenina' },
  unreadInbox: 3,
  races: { running: 'race-crime', invite: 'race-pride', count: 3 },
  checkpoint: { setByIris: 'cp-crime-120-iris' },
  clubs: { mine: 'nightshift', open: 'russians' },
  readAlong: 'readalong-dracula',
  /** The read-along under way that the User has joined (The Mummy, a chapter a day). */
  runningReadAlong: 'readalong-mummy',
  friends: ['iris', 'pixel', 'marlow'],
  friendRequest: 'fr-clerval',
  /** A reader who is neither a friend nor shares a club. */
  stranger: 'thornfield',
  savedWords: 5,
  dictionaryWord: 'garret',
  paper: {
    mine: 'paper-corvid-dracula',
    incoming: 'req-pixel-dracula',
    outgoing: ['req-corvid-kidnapped', 'req-corvid-beetle'],
  },
  savedPlace: 'The library steps',
  seals: 24,
} as const;
