/**
 * The Races group's own strings: the Races_Screen (#race), the New_Race_Screen (#newrace), the
 * Race_End_Screen (#raceend) and the Leaderboard (#league). The Prototype words these screens the
 * same in both themes (no `data-spooky` in the group). Each comment names the Prototype source;
 * numbers the screens compute are placeholders. Entries marked "Requirement" have no Prototype
 * wording of their own and follow the requirement's.
 */
import { defineCopy } from '../define';

export const races = defineCopy({
  // Races_Screen (#race)
  'races.title': { day: 'Compete' }, // index.html:849; Races and the Leaderboard under one tab (UI review)
  'races.tabs': { day: 'Races or the leaderboard' },
  'races.tabRaces': { day: 'Races' },
  'races.tabBoard': { day: 'Leaderboard' },
  'races.start': { day: 'Start a race' }, // index.html:849
  'races.wellLabel': { day: '{title} race' }, // index.html:850 aria-label
  'races.readersEnds': { day: '{n} readers · ends {day}' }, // index.html:853
  'races.readersOpen': { day: '{n} readers · no deadline' }, // Requirement 48.2, a race with no deadline
  'races.trackLabel': { day: 'You are {place} of {n}, at page {page} of {pages}' }, // Requirement 47.1, the Track's role="img"
  'races.you': { day: 'You' }, // index.html:865
  // The New_Race_Screen's book picker (UI review)
  'newRace.pickBook': { day: 'Choose the book' },
  'newRace.pickReading': { day: 'Reading' },
  'newRace.pickUpNext': { day: 'Up next' },
  // The league week's results card (UI review)
  'races.weekOver': { day: 'The week is over' },
  'races.weekPlace': { day: 'You came {place} of {size} readers.' },
  'races.weekGotIt': { day: 'Got it' },
  // Race invites at the top of Races (UI review)
  'races.invitedTitle': { day: 'Invited' },
  'races.invitedSub': { day: '{name} invites you · {length}' },
  'races.lengthTwoWeeks': { day: '2 weeks' },
  'races.lengthFourWeeks': { day: '4 weeks' },
  'races.lengthNoDeadline': { day: 'no deadline' },
  'races.join': { day: 'Join' },
  'races.joined': { day: 'You are in' },
  'races.decline': { day: 'Decline' },
  'races.page': { day: 'p. {page}' }, // index.html:864
  'races.checkpoints': { day: '{passed} of {met} passed' }, // index.html:864, in words (UI review)
  'races.racePages': { day: '{n} of {d}' }, // race pages over the distance with Even start (UI review)
  'races.standLabel': { day: '{rank}. {name}, {where}, {passed} of {met} checkpoints' }, // Requirement 47.1
  'races.standHeldLabel': { day: '{rank}. {name}, {where}, {passed} of {met} checkpoints, held at a checkpoint' }, // Requirement 47.1
  'races.pageLabel': { day: 'page {page}' }, // Requirement 47.1
  'races.finishedLabel': { day: 'finished {date}' }, // Requirement 49.1
  // every page counts toward the goal and streak; only the race place waits at a checkpoint (UI review)
  'races.rule': { day: 'Every page counts for your goal and streak. In the race, pages past a checkpoint count once you answer it.' }, // index.html:869
  'races.waitingSub': { day: 'Invitations out to {names} · it starts when one joins' }, // app.js:832
  'races.namesJoin': { day: ' and ' }, // app.js:832 names.join(' and ')
  'races.waitingStamp': { day: 'Waiting' }, // index.html:873
  'races.setcpTitle': { day: 'Set a checkpoint' }, // index.html:875
  'races.setcpSay': { day: '{N} readers are behind you. Ask them one question about pages {a} to {b}.' }, // index.html:876
  'races.setcpSayOne': { day: '{N} reader is behind you. Ask them one question about pages {a} to {b}.' }, // Requirement 47.3, one reader
  'races.writeQuestion': { day: 'Write a question' }, // index.html:877
  'races.finishedTitle': { day: 'Finished races' }, // index.html:881
  'races.wonOf': { day: '{w} won of {n}' }, // index.html:881
  'races.finishedWon': { day: 'You won · ended {date}' }, // index.html:882
  'races.finishedPlace': { day: 'You came {place} · ended {date}' }, // Requirement 47.4, a race the User did not win
  'races.leagueTitle': { day: 'This week' }, // index.html:885, 964: the whole library's ranking (UI review)
  'races.xp': { day: '{xp} XP' }, // index.html:887
  'races.leagueRowLabel': { day: '{rank}. {name}, {xp} XP' }, // Requirement 49.5

  // New_Race_Screen (#newrace)
  'newRace.title': { day: 'Start a race' }, // index.html:901
  'newRace.book': { day: 'Book' }, // index.html:902
  'newRace.bookMeta': { day: '{pages} pages · {c} checkpoints' }, // index.html:903, app.js:710
  'newRace.change': { day: 'Change' }, // index.html:903
  'newRace.readers': { day: 'Readers' }, // index.html:904
  'newRace.inviteLink': { day: 'Invite by link' }, // index.html:910
  'newRace.inviteLinkDone': { day: 'Invite link copied' }, // index.html:910 data-done
  'newRace.length': { day: 'Length' }, // index.html:912
  'newRace.twoWeeks': { day: '2 weeks' }, // index.html:914
  'newRace.fourWeeks': { day: '4 weeks' }, // index.html:915
  'newRace.noDeadline': { day: 'No deadline' }, // index.html:916
  'newRace.perDay': { day: '{n} pages a day' }, // index.html:914
  'newRace.firstToLast': { day: 'First to the last page' }, // index.html:916
  'newRace.rules': { day: 'Rules' }, // index.html:918
  'newRace.evenStart': { day: 'Even start' }, // index.html:920
  'newRace.evenStartDetail': { day: "Scaled to each reader's usual pace" }, // index.html:920
  'newRace.ghostPace': { day: 'Ghost pace' }, // index.html:921
  'newRace.ghostPaceDetail': { day: "Late joiners race the leader's pace" }, // index.html:921
  'newRace.gated': { day: 'Checkpoints gate pages' }, // index.html:922
  'newRace.alwaysOn': { day: 'Always on' }, // index.html:922
  'newRace.sendOne': { day: 'Send {n} invitation' }, // app.js:316
  'newRace.sendMany': { day: 'Send {n} invitations' }, // index.html:924, app.js:316
  'newRace.pickFirst': { day: 'Pick a reader first' }, // app.js:316

  // Race_End_Screen (#raceend)
  'raceEnd.title': { day: 'Race over' }, // index.html:934
  'raceEnd.wellLabel': { day: '{title} race, final result' }, // index.html:935 aria-label
  'raceEnd.readersEnded': { day: '{n} readers · ended {date}' }, // index.html:938
  'raceEnd.daysOne': { day: '{d} day' }, // Requirement 49.1, one day
  'raceEnd.daysMany': { day: '{d} days' }, // index.html:949
  'raceEnd.daysLabel': { day: 'First to last page' }, // index.html:949
  'raceEnd.xp': { day: '+{xp}' }, // index.html:949
  'raceEnd.xpLabel': { day: 'XP earned' }, // index.html:949
  'raceEnd.passed': { day: '{a} of {b}' }, // index.html:950
  'raceEnd.passedLabel': { day: 'Checkpoints passed' }, // index.html:950
  'raceEnd.setLabel': { day: 'Questions you set' }, // index.html:950
  'raceEnd.sealTitle': { day: 'Wax seal: {name}' }, // index.html:952
  'raceEnd.sealLine': { day: 'Pressed on {date}, the day you reached the last page.' }, // index.html:952
  'raceEnd.sealFirstRace': { day: 'First race' }, // index.html:1540
  'raceEnd.sealRacesWon3': { day: '3 races won' }, // index.html:1540
  'raceEnd.sealGhostRacer': { day: 'Ghost racer' }, // index.html:1540
  'raceEnd.sealPhotoFinish': { day: 'Photo finish' }, // index.html:1540
  'raceEnd.sealGiltLeague': { day: 'Top ten' }, // index.html:1540
  'raceEnd.rematch': { day: 'Rematch' }, // index.html:953
  'raceEnd.share': { day: 'Share' }, // index.html:953
  'raceEnd.shareDone': { day: 'Result copied' }, // index.html:953 data-done
  'raceEnd.shareText': { day: '{title}: {place} of {n} readers in our Cread race, ended {date}.' }, // Requirement 49.3

  // League_Screen (#league)
  'league.lead': { day: 'Every reader, ranked by XP earned this week. It ends {day} at {time}. Every page you read and every checkpoint you pass earn XP.' }, // index.html:966
  'league.size': { day: '{n} readers ranked this week' },
  'league.sizeOne': { day: 'Only you so far this week' },
  'league.gap': { day: '···' }, // index.html:971, 978
});
