/**
 * The Today group's screens: Today (10), Streak (11), Lapsed (12), Quests (13) and Inbox (14),
 * design/index.html lines 238-427. The night wordings the Prototype marks with `data-spooky` on these
 * screens are in nightWordings.ts (`today.currentBookEyebrow`, `today.shelfPlate`, `streak.days`,
 * `lapsed.title`, `lapsed.longestLabel`); the singular and short forms of those pairs, which the
 * requirements add (28.9, 28.11), carry the same night words here.
 *
 * Numbers are placeholders filled from their source (79.1); "200 XP" is a fixed rule (79.2).
 */
import { defineCopy } from '../define';

export const today = defineCopy({
  // Today_Screen top bar (index.html:245-246, 27.1, 27.2)
  // Today's daily part on the current book well (UI review)
  // Today with no current book (UI review)
  'today.pickEyebrow': { day: "Pick today's book", spooky: "Pick tonight's book" },
  'today.pickDetail': { day: '{author} · {m} min' },
  // where each pick comes from: the reader's Up next shelf, or Cread's featured shelf (user, 4 Dec)
  'today.pickUpNext': { day: '{author} · Up next' },
  'today.pickFeatured': { day: '{author} · Featured', spooky: '{author} · Unearthed' },
  // The read-along well once a joined read-along has started (UI review)
  'today.readAlongToday': { day: "Read-along · today's entry" },
  'today.readAlongNext': { day: 'Read-along · next entry {day} {month}' },
  'today.readEntry': { day: "Read today's entry" },
  'today.partEyebrow': { day: "Today's part", spooky: "Tonight's part" },
  'today.partPages': { day: 'Pages {a} to {b}' },
  'today.readPart': { day: "Read today's part", spooky: "Read tonight's part" },
  // the User's XP chip beside the streak (device review, 30 Nov)
  'today.xpUnit': { day: 'XP' },
  'today.xpLabel': { day: '{xp} XP. Open your streak, where XP buys freezes' },
  'today.leagueTitle': { day: 'Leaderboard' },
  'today.leagueRank': { day: '{rank} of {size} this week' },
  'today.profileLabel': { day: 'Leaderboard, {rank} of {size} this week' },
  'today.inbox': { day: 'Inbox' },
  'today.inboxNew': { day: 'Inbox, {n} new' },
  'today.streakLabel': { day: '{s} day streak' },

  // The current book well (index.html:249-266, 27.3, 27.5)
  'today.coverLabel': { day: 'Cover of {title}' },
  'today.percentRead': { day: '{pct} percent read' },
  'today.pageOf': { day: 'Page {p} of {total}' },
  'today.pageOfCheckpoint': { day: 'Page {p} of {total} · {m} min to checkpoint' },
  'today.ringLabel': { day: '{read} of {goal} pages read today' },
  'today.ringValue': { day: '{read}/{goal}' },
  'today.pagesLeft': { day: '{k} pages left today' },
  'today.pageLeft': { day: '1 page left today' },
  'today.keepStreak': { day: 'They keep your {s}-day streak going.' },
  'today.newCandle': { day: 'They light a new candle.' },
  'today.goalMet': { day: "Today's goal is met" },
  'today.streakLit': { day: 'Your {s}-day streak is lit.' },
  'today.readNext': { day: 'Read the next {k} pages' },
  'today.readNextOne': { day: 'Read the next page' },
  'today.keepReading': { day: 'Keep reading' },

  // Race block (index.html:269-279, 27.6, 27.11)
  'today.raceTitle': { day: 'Race' },
  'today.seeAllReaders': { day: 'See all {n} readers' },
  'today.trackLabel': { day: 'Race positions: {list}' },
  'today.trackReader': { day: '{name} page {page}' },
  'today.you': { day: 'you' },
  'today.raceAhead': { day: '{name} is {d} pages ahead' },
  'today.raceAheadOne': { day: '{name} is 1 page ahead' },
  'today.raceCheckpoint': { day: ' and left you a checkpoint at page {c}.' },
  'today.raceAheadEnd': { day: '.' },
  'today.raceLead': { day: 'You lead the race.' },

  // Today's quests (index.html:281-288) and the Quests_Screen rows (index.html:383-387, 29.1)
  'today.questsTitle': { day: "Today's quests" },
  'today.seeAllQuests': { day: 'See all quests' },
  'quests.readGoal': { day: 'Read {n} pages' },
  'quests.passCheckpoint': { day: 'Pass one checkpoint' },
  'quests.readTogether': { day: 'Read {n} pages with {name}' },
  // a reader with no friend yet: the server sends the quest with no partner (device review)
  'quests.readTogetherFriend': { day: 'Read {n} pages with a friend' },
  'quests.together': { day: 'Together' },
  'quests.count': { day: '{progress}/{target}' },

  // Friends feed (index.html:290-296, 27.12, 27.13)
  'today.friendsTitle': { day: 'Friends' },
  'today.openClub': { day: 'Open your club' },
  // the event follows the bold name, so it starts with the space between them
  'today.feedFinishedPart': { day: ' finished Part {part} of {title}' },
  'today.feedStreak': { day: ' reached a {days}-day streak' },
  'today.feedRereading': { day: ' missed your checkpoint at page {page} and is rereading' },
  'today.feedPagesToday': { day: '{n} pages today · {ago}' },
  'today.feedThisMorning': { day: 'This morning' },
  'today.kudos': { day: 'Give kudos' },

  // Read-along well (index.html:299-309, 27.6)
  'today.readAlongEyebrow': { day: 'Read-along · starts {day} {month}' },
  'today.seeReadAlong': { day: 'See the read-along' },

  // Your shelf (index.html:311-318, 27.6, 13.5, 13.6)
  'today.shelfTitle': { day: 'Your shelf' },
  'today.openLibrary': { day: 'Open the library' },
  'today.addBook': { day: 'Add a book' },
  'today.faceoutLabel': { day: '{title}, {pct} percent read' },

  // Streak_Screen (index.html:328-355, 28.9, 28.10, 28.17)
  'streak.title': { day: 'Streak' },
  'streak.day': { day: '1 day', spooky: '1 night' },
  'streak.goesOut': { day: "Tonight's candle goes out at midnight. {k} pages relight it." },
  'streak.goesOutOne': { day: "Tonight's candle goes out at midnight. 1 page relights it." },
  'streak.litToday': { day: "Today's candle is lit. Tomorrow, {goal} pages keep it burning." },
  'streak.calNote': { day: '{read} · {frozen}' },
  'streak.daysRead': { day: '{r} days read' },
  'streak.dayRead': { day: '1 day read' },
  'streak.freezes': { day: '{z} freezes' },
  'streak.freeze': { day: '1 freeze' },
  'streak.weekdays': { day: 'M T W T F S S' },
  'streak.calLabel': { day: '{month}: {read}. Today is the {today}.' },
  'streak.calNothing': { day: 'nothing read yet' },
  'streak.calReadOn': { day: 'read on {runs}' },
  'streak.calRun': { day: 'every day from the {from} to the {to}' },
  'streak.calDay': { day: 'the {day}' },
  'streak.calAnd': { day: '{a} and {b}' },
  'streak.calExceptOne': { day: '{read} except {days}, which used a freeze' },
  'streak.calExceptMany': { day: '{read} except {days}, which used freezes' },
  'streak.freezesInStore': { day: '{f} freezes in store' },
  'streak.freezeInStore': { day: '1 freeze in store' },
  'streak.freezeCovers': { day: 'A freeze covers one missed day' },
  'streak.buyFreeze': { day: 'Buy for 200 XP' },
  // UI review: one XP currency, a store of 2
  'streak.storeFull': { day: 'Store full' },
  'streak.balance': { day: 'You have {xp} XP' },
  'streak.balanceDrop': { day: 'You have {xp} XP · buying puts you {place} this week' },
  'today.freezeKept': { day: 'A freeze kept your {s} days.', spooky: 'A freeze kept your {s} nights.' },
  'streak.inStore': { day: '{n} in store' },
  'streak.friendDays': { day: '{d} days with {name}' },
  'streak.friendDay': { day: '1 day with {name}' },
  'streak.friendNeeds': { day: 'A friend streak needs both of you' },
  'streak.nextSeal': { day: 'Next wax seal at {t} days' },
  'streak.toGo': { day: '{n} days to go' },
  'streak.toGoOne': { day: '1 day to go' },
  'streak.ifMiss': { day: 'If you miss a day' },
  'streak.morningAfter': { day: 'What the morning after looks like' },

  // Lapsed_Screen (index.html:362-371, 28.11 to 28.14, 28.16)
  'lapsed.lead': { day: 'Nothing was read yesterday.' },
  // the bold line follows the lead on its line, so it starts with the space between them
  'lapsed.burned': { day: ' It had burned for {s} days.' },
  'lapsed.burnedOne': { day: ' It had burned for 1 day.' },
  'lapsed.longestLabelOne': { day: 'Day, your longest yet', spooky: 'Night, your longest yet' },
  'lapsed.daysLabel': { day: 'Days', spooky: 'Nights' },
  'lapsed.dayLabel': { day: 'Day', spooky: 'Night' },
  'lapsed.freezesLabel': { day: 'Freezes in store' },
  'lapsed.freezeLabel': { day: 'Freeze in store' },
  'lapsed.rule': { day: 'A freeze covers one missed day. Spend one before midnight and the {s} days stand.' },
  'lapsed.ruleOne': { day: 'A freeze covers one missed day. Spend one before midnight and the 1 day stands.' },
  'lapsed.spend': { day: 'Spend a freeze' },
  'lapsed.spent': { day: 'Freeze spent. The {s} days stand' },
  'lapsed.spentOne': { day: 'Freeze spent. The 1 day stands' },
  'lapsed.newCandle': { day: 'Light a new candle: read {goal} pages' },

  // Quests_Screen (index.html:379-400, 29.1 to 29.3)
  'quests.title': { day: 'Quests' },
  'quests.today': { day: 'Today' },
  'quests.hoursLeft': { day: '{h} h left' },
  'quests.togetherSplit': { day: 'You {you} · {name} {them}' }, // a together quest's pages by each side (UI review)
  'quests.huntEyebrow': { day: "This week's hunt" },
  'quests.huntTitle': { day: 'Find the line' },
  'quests.huntTitleIn': { day: 'Find the line in {title}' }, // names the hunt's book (UI review)
  'quests.huntScrap': { day: '{clue} Find the sentence and tap it.' },
  'quests.linesFound': { day: '{n} of {total} lines found' },
  'quests.openHunt': { day: 'Open the book to hunt' },
  // the hunt stays sealed until its chapter is read, so the clue never points ahead (user review, 30 Nov)
  'quests.huntScrapIn': { day: '{clue} It is somewhere in {place}. Find the sentence and tap it.' },
  'quests.huntLockedTitle': { day: 'Not read that far yet', spooky: 'Still sealed' },
  'quests.huntLockedLine': {
    day: "This week's line is in {place}. Read to page {p} and the clue opens.",
    spooky: "This week's line lies in {place}. Read to page {p} and the seal breaks.",
  },
  'quests.huntLockedLineNoPlace': {
    day: 'Read to page {p} and the clue opens.',
    spooky: 'Read to page {p} and the seal breaks.',
  },
  'quests.huntKeepReading': { day: 'Keep reading' },
  // every line of the week found (user review, 30 Nov)
  'quests.huntDoneTitle': { day: 'Hunt complete', spooky: 'The hunt is over' },
  'quests.huntDone': { day: 'You found all {total} lines this week. A new hunt starts on Monday.' },
  // for a reader who remembers the words of the line (user review, 30 Nov)
  'quests.searchHunt': { day: 'Search for the words' },
  'quests.monthSeal': { day: '{month} seal' },
  'quests.daysLeft': { day: '{d} days left' },
  'quests.dayLeft': { day: '1 day left' },
  'quests.monthRead': { day: 'Read {target} pages in {month}' },

  // Inbox_Screen (index.html:408-421, 30.1 to 30.9)
  'inbox.title': { day: 'Inbox' },
  'inbox.time': { day: '{detail} · {ago}' },
  'inbox.answerIt': { day: 'Answer it' },
  'inbox.readNow': { day: 'Read now' },
  'inbox.answer': { day: 'Answer' },
  'inbox.agreed': { day: 'Agreed' },
  'inbox.declined': { day: 'Declined' },
  'inbox.join': { day: 'Join' },
  'inbox.joined': { day: 'You are in' },
  'inbox.accept': { day: 'Accept' },
  'inbox.friends': { day: 'Friends' },
  'inbox.openExchange': { day: 'Open the exchange' },
  'inbox.openLeague': { day: 'Open the leaderboard' },
  'inbox.openStreak': { day: 'Open the streak' },
  'inbox.openClub': { day: 'Open the club' },
});
