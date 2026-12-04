/**
 * The repository methods that only read (backend Requirement 36.1): the Client_Adapter retries these on
 * `unavailable` with backoff, and never retries a change, which might have happened before the reply was
 * lost. Typed over each interface's keys, so a renamed method fails the type check here.
 */
import type { Repositories, RepoName } from '../repositories';

export const REPO_READS: { readonly [K in RepoName]: readonly (keyof Repositories[K])[] } = {
  auth: ['accountEmail', 'deletionSummary'],
  profile: ['checkName', 'getCard', 'getMyProfile'],
  catalogue: ['getBook', 'getBooks', 'getBookDetail', 'firstBookOptions', 'featured', 'drawer', 'search', 'bestMatch', 'listAll'],
  shelf: ['getLibrary'],
  reading: ['getState', 'listStates', 'todaySummary', 'friendsInBook', 'chapterDone', 'finishedSummary', 'dailyPart'],
  streak: ['getStreak', 'friendStreak'],
  quest: ['getBoard'],
  inbox: ['list', 'unreadCount'],
  race: ['list', 'get', 'result'],
  checkpoint: ['get', 'forBook', 'passages', 'draft', 'verify'],
  league: ['getStanding', 'getLeague'],
  note: ['forBook'],
  word: ['dictionary', 'lookup', 'listSaved'],
  club: ['listMine', 'get', 'listOpen', 'getReadAlong', 'nextReadAlong', 'mates'],
  friend: ['list', 'requests', 'profile', 'suggestions', 'searchReaders', 'blocked'],
  feed: ['list'],
  exchange: ['myShelf', 'shelvesToBrowse', 'theirShelf', 'incoming', 'outgoing', 'getRequest'],
  swap: ['list', 'get'],
  chat: ['get', 'meetPlaces'],
  place: ['search', 'saved', 'clubPlaces'],
  seal: ['list'],
  settings: ['get'],
};

export function isRead(repo: RepoName, method: string): boolean {
  return (REPO_READS[repo] as readonly string[]).includes(method);
}
