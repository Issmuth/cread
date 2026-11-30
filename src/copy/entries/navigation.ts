/**
 * Navigator strings: the Tab_Bar's own label and the screen names.
 *
 * The screen names are the `.shot-head h3` captions of `design/index.html` (and the headings of
 * `design/flows.md`), keyed by the screen's section id. The Prototype words them the same in both
 * themes.
 */
import { defineCopy } from '../define';

export const navigation = defineCopy({
  // `<nav class="tabs" aria-label="App sections">` (index.html, every tab screen)
  'tabs.label': { day: 'App sections' },

  // A link that leads nowhere (UI review): the Not-found screen and missing-subject screens
  'notFound.title': { day: 'Nothing here', spooky: 'Crumbled to dust' },
  'notFound.line': { day: 'This link leads nowhere. What it pointed to may have moved or ended.' },
  'notFound.back': { day: 'Back to Today' },
  'notFound.noBook': { day: 'No book was named, so there is nothing to show.' },
  'notFound.noReader': { day: 'No reader was named, so there is no shelf to show.' },
  'notFound.noSwap': { day: 'No swap was named, so there is no chat to show.' },

  'screens.welcome': { day: 'Welcome' },
  'screens.signup': { day: 'Sign up' },
  'screens.login': { day: 'Log in' },
  'screens.card': { day: 'Reader card' },
  'screens.goal': { day: 'Daily goal' },
  'screens.comfort': { day: 'Reading comfort' },
  'screens.room': { day: 'Reading room' },
  'screens.reminder': { day: 'Reminder' },
  'screens.firstbook': { day: 'First book' },
  'screens.today': { day: 'Today' },
  'screens.streak': { day: 'Streak' },
  'screens.lapsed': { day: 'A missed day' },
  'screens.quests': { day: 'Quests' },
  'screens.inbox': { day: 'Inbox' },
  'screens.library': { day: 'Library' },
  'screens.shelf': { day: 'Whole shelf' },
  'screens.drawer': { day: 'Catalogue drawer' },
  'screens.book': { day: 'Book page' },
  'screens.reader': { day: 'Reader' },
  'screens.menu': { day: 'Reader menu' },
  'screens.booksearch': { day: 'Search the book' },
  'screens.contents': { day: 'Contents' },
  'screens.aids': { day: 'Reading aids' },
  'screens.checkpoint': { day: 'Checkpoint' },
  'screens.write': { day: 'Write a checkpoint' },
  'screens.done': { day: 'Chapter done' },
  'screens.finished': { day: 'Book finished' },
  'screens.words': { day: 'Word review' },
  'screens.race': { day: 'Compete' },
  'screens.newrace': { day: 'Start a race' },
  'screens.raceend': { day: 'Race result' },
  'screens.league': { day: 'Leaderboard' },
  'screens.club': { day: 'Club' },
  'screens.note': { day: 'Margin note' },
  'screens.members': { day: 'Club members' },
  'screens.find': { day: 'Find readers' },
  'screens.newclub': { day: 'Start a club' },
  'screens.readalong': { day: 'Read-along' },
  'screens.friend': { day: 'Friend profile' },
  'screens.exchange': { day: 'Exchange' },
  'screens.addpaper': { day: 'Add a paper book' },
  'screens.addown': { day: 'A book of your own' },
  'screens.theirshelf': { day: 'Their shelf' },
  'screens.swapoffer': { day: 'An offer' },
  'screens.swapdone': { day: 'Swap agreed' },
  'screens.swapchat': { day: 'Swap chat' },
  'screens.profile': { day: 'Your card' },
  'screens.friends': { day: 'Friends' },
  'screens.seals': { day: 'Wax seals' },
  'screens.settings': { day: 'Settings' },
  'screens.places': { day: 'Meet-up places' },
  'screens.account': { day: 'Account' },
});
