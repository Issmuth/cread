/**
 * The Guide (user, 4 Dec): Folio's tips, shown the first time a screen opens (`src/guide/tours.ts`).
 * By day Folio is a small leather-bound book; after dark it is the ghost of one, and says so. Each tip
 * names only what the screen does not already say in words.
 */
import { defineCopy } from '../define';

export const guide = defineCopy({
  'guide.name': { day: 'Folio', spooky: "Folio's ghost" },
  'guide.label': { day: 'A tip from Folio', spooky: "A whisper from Folio's ghost" },
  'guide.next': { day: 'Next', spooky: 'Onward' },
  'guide.done': { day: 'Got it', spooky: 'Understood' },
  'guide.skip': { day: 'Skip tips', spooky: 'Begone' },
  'guide.skipLabel': { day: "Skip this screen's tips" },
  'guide.stepOf': { day: '{n} of {m}' },
  'guide.tapOn': { day: 'Tap anywhere to go on' },

  'guide.hello': {
    day: "Hello, I'm Folio. The first time you open a screen, I'll point out the few things on it that aren't obvious.",
    spooky:
      "Don't scream. I'm what's left of Folio, and I haunt these pages. The first time you enter a room, I'll show you what lurks in it.",
  },

  // Settings, under Appearance
  'settings.guide': { day: 'Tips from Folio', spooky: "Whispers from Folio's ghost" },
  'settings.guideDetail': {
    day: "The first time you open a screen, Folio points out what isn't obvious.",
    spooky: "The first time you enter a room, Folio's ghost shows you what lurks in it.",
  },
  'settings.guideAgain': { day: 'Show every tip again' },
  'settings.guideAgainDone': { day: 'Tips will show again', spooky: 'Folio will haunt you again' },

  // Today
  'guide.today.rank': {
    day: "That's you, and your place on this week's leaderboard. Every page you read earns XP. Tap here to see the whole ranking.",
    spooky: "That's you, and your place among this week's readers. Every page earns XP. Tap here to see who walks ahead of you in the dark.",
  },
  'guide.today.streak': {
    day: 'Your streak and your XP. Read your daily pages to keep the flame lit. Tap it to spend XP on freezes, which save a day you miss.',
    spooky: 'Your candle and your XP. Feed it pages every night or it gutters out. Tap it to trade XP for freezes, which guard a night you miss.',
  },
  'guide.today.book': {
    day: "Today's reading: your book, how far you are and the minutes to its next checkpoint. The ring fills with today's pages toward your goal, and the button opens the book where you stopped.",
    spooky:
      "Tonight's reading: your book, how far you are and the minutes to its next checkpoint. The ring fills with tonight's pages toward your goal, and the button opens the book where you stopped.",
  },
  'guide.today.quests': {
    day: "Three small quests a day, for extra XP. 'See all' also leads to the weekly hunt for lines hidden in the books.",
    spooky: "Three small rites a night, for extra XP. 'See all' also leads to the weekly hunt for lines buried in the books.",
  },
  'guide.today.race': {
    day: "A race you're in. Each pin is a reader on the same book. Checkpoints hold everyone until they answer a question.",
    spooky: "A race you're in. Each pin is a soul on the same book. Checkpoints hold everyone until they answer a question.",
  },
  'guide.today.tabs': {
    day: 'Only the open tab shows its name. The others are Library, Compete for races and the leaderboard, Club, and your face, which opens your card.',
    spooky:
      'Only the open door shows its name. The others are Library, Compete for races and the leaderboard, Club, and your face, which opens your card.',
  },

  // Reader
  'guide.reader.turn': {
    day: 'Tap the right side of the page, or swipe it left, to turn the page. The left side goes back a page.',
    spooky: 'Tap the right side of the page, or swipe it left, to turn the page. The left side takes you back, if you dare.',
  },
  'guide.reader.menu': {
    day: "Tap the middle of the page, or flick it up, and the page zooms out to the book's menu. Let me show you.",
    spooky: "Tap the middle of the page, or flick it up, and the page shrinks away to the book's menu. Watch.",
  },
  'guide.reader.menuTop': {
    day: "Up here: the arrow closes the book, the glass searches inside it, Aa sets the type, size and paper, and the dots open the book's page.",
  },
  'guide.reader.menuLinks': {
    day: "How far the next checkpoint is, and the page you're on. 'Go to' jumps to any page or chapter you've read.",
  },
  'guide.reader.menuTrack': {
    day: 'Your race on this book: your pin, the other readers, and the checkpoints still ahead.',
    spooky: 'Your race on this book: your pin, the other souls, and the checkpoints still ahead.',
  },
  'guide.reader.menuActions': {
    day: "Contents and chapters, the notes in this book, the words you've saved for review, and the weekly hunt.",
    spooky: "Contents and chapters, the notes in this book, the words you've saved to haunt you, and the weekly hunt.",
  },
  'guide.reader.menuBack': {
    day: 'Tap the page, or flick it down, to go back to reading.',
    spooky: 'Tap the page, or flick it down, to sink back into the story.',
  },
  // labels inside the lit tap zones
  'guide.mark.back': { day: 'Back' },
  'guide.mark.next': { day: 'Next page' },
  'guide.mark.menu': { day: 'Menu' },
  'guide.mark.read': { day: 'Back to reading' },
  'guide.reader.word': {
    day: 'Press and hold any word to look it up. Save it, and it comes back tomorrow for review.',
    spooky: 'Press and hold any word to learn its meaning. Save it, and it comes back tomorrow to haunt you.',
  },
  'guide.reader.checkpoint': {
    day: "The next checkpoint. When you reach it, a question about what you've read lets you go on.",
    spooky: "The next checkpoint. When you reach it, the book won't let you pass until you answer its question.",
  },
  'guide.reader.goto': {
    day: "This is the printed book's page. Your screen holds less than a printed page, so it can take two or three turns before the number goes up. Tap it to jump to any page or chapter you've read.",
    spooky:
      "This is the printed book's page. Your screen holds less than a printed page, so it can take two or three turns before the number creeps up. Tap it to jump to any page or chapter you've read.",
  },

  // Library
  'guide.library.upnext': {
    day: 'Up next is your reading queue. The + adds a book, and the brass plates open a whole shelf to sort and search.',
  },
  'guide.library.paper': {
    day: 'Your paper books, the ones on your real shelves. Add them, and swap them with friends and club members in Exchange.',
    spooky: 'Your paper books, the ones in the flesh. Add them, and trade them with friends and club members in Bargains.',
  },

  // Compete
  'guide.race.track': {
    day: 'Each pin is a reader on this book, and the marks are checkpoints. No one gets past one without answering it.',
    spooky: 'Each pin is a soul on this book, and the marks are checkpoints. No one gets past one without answering it.',
  },
  'guide.race.tabs': {
    day: 'Races are between friends and club members. The Leaderboard ranks every reader by the XP they earn this week.',
  },

  // Club
  'guide.club.pick': {
    day: "Tap the club's name to switch clubs, find one or start your own. The faces open the member list.",
    spooky: "Tap the club's name to switch covens, find one or start your own. The faces open the member list.",
  },

  // Exchange
  'guide.exchange.shelf': {
    day: 'A dot marks a book open to swap. Tap a spine to change that. Only your friends and club members can see this shelf.',
  },
});
