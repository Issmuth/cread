/**
 * Every wording the Prototype changes after dark (5.1): the 36 `data-spooky` attributes inside the
 * screens and sheets of `design/index.html` (35 distinct pairs, as the Short reads drawer and the
 * Drawer_Screen heading share one), and the 3 night wordings `design/app.js` sets. The comment on
 * each entry names the Prototype source. The Exchange group heading on the design board (line 1216)
 * sits outside every screen and has no entry of its own; it shares `exchange.title`.
 *
 * Numbers the screens compute are placeholders. With the Prototype's sample values filled in, each
 * entry reads exactly as the Prototype's day and night text.
 */
import { defineCopy } from '../define';

export const nightWordings = defineCopy({
  // Welcome_Screen (#welcome)
  'welcome.wordmark': { day: 'CREAD', spooky: 'Cread' }, // index.html:41
  'welcome.line': {
    day: 'Read the classics with friends, ten minutes a day.',
    spooky: 'Read the dark classics with friends, ten minutes a night.',
  }, // index.html:42
  'welcome.fine': {
    day: 'Free to read. Every book is in the public domain.',
    spooky: 'Free to read. Every author here is long dead.',
  }, // index.html:46

  // Room_Screen (#room)
  'room.lead': {
    day: 'The same library by day or after dark. You can change it in Settings.',
    spooky: 'The lights are out. Settings brings them back.',
  }, // index.html:165

  // Reminder_Screen (#reminder), the sample notification
  'reminder.notificationBody': {
    day: 'Your book is open where you left it. Ten minutes keep your candle lit.',
    spooky: 'Something waits where you left off. Ten minutes keep your candle lit.',
  }, // index.html:203

  // First_Book_Screen (#firstbook)
  'firstBook.title': {
    day: 'Start with one you can finish tonight',
    spooky: 'Start with one to finish before midnight',
  }, // index.html:215
  'firstBook.lead': {
    // the books' own checkpoints are one every 20 pages, so a short story may have a few (device review)
    day: 'Three short stories, each with a few checkpoints.',
    spooky: 'Three short horrors, each with a few checkpoints.',
  }, // index.html:216

  // Tab_Bar
  'tabs.today': { day: 'Today', spooky: 'Tonight' }, // app.js:138

  // Today_Screen (#today)
  'today.currentBookEyebrow': { day: 'Your current book', spooky: "Tonight's reading" }, // index.html:253
  'today.shelfPlate': { day: '{o} open · {f} finished', spooky: '{o} open · {f} laid to rest' }, // index.html:317

  // Streak_Screen (#streak)
  'streak.days': { day: '{s} days', spooky: '{s} nights' }, // index.html:332

  // Lapsed_Screen (#lapsed)
  'lapsed.title': { day: 'Your candle went out', spooky: 'The candle is out' }, // index.html:364
  'lapsed.longestLabel': { day: 'Days, your longest yet', spooky: 'Nights, your longest yet' }, // index.html:367

  // Library_Screen (#library) plates and drawers; the drawer names are also the Drawer_Screen headings
  'library.finishedPlate': { day: 'Finished · {n}', spooky: 'Laid to rest · {n}' }, // index.html:449
  'library.upNextPlate': { day: 'Up next · {n}', spooky: 'Waiting · {n}' }, // index.html:455
  'library.paperPlate': { day: 'On paper · {n}', spooky: 'In the flesh · {n}' }, // index.html:461, app.js:786
  'library.drawer.shortReads': { day: 'Short reads', spooky: 'Ghost stories' }, // index.html:466, 501
  'library.drawer.gothic': { day: 'Gothic', spooky: 'Vampires' }, // index.html:467
  'library.drawer.russianNovels': { day: 'Russian novels', spooky: 'Haunted houses' }, // index.html:468
  'library.drawer.mystery': { day: 'Mystery', spooky: 'Mad science' }, // index.html:469
  'library.drawer.adventure': { day: 'Adventure', spooky: 'Weird tales' }, // index.html:470
  'library.drawer.poetry': { day: 'Poetry', spooky: 'Graveyard verse' }, // index.html:471

  // Shelf_Screen (#shelf)
  'shelf.title': { day: 'Finished', spooky: 'Laid to rest' }, // index.html:484
  // The Explore tab's featured shelf and its Shelf_Screen (UI review, screen 15)
  'library.featuredPlate': { day: 'Featured · {n}', spooky: 'Unearthed · {n}' },
  'shelf.featuredTitle': { day: 'Featured', spooky: 'Unearthed' },
  'shelf.catalogueTitle': { day: 'All books', spooky: 'Every tome' },

  // Drawer_Screen (#drawer), Short reads
  'drawer.shortReadsLead': {
    day: '38 stories under 20 minutes. Shortest first.',
    spooky: '24 tales under 20 minutes. Shortest first, lights on.',
  }, // index.html:502

  // Book_Search_Screen (#booksearch), the locked panel
  'bookSearch.lockedTitle': { day: '{m} more past your page', spooky: '{m} more lie ahead' }, // index.html:636

  // Chapter_Done_Screen (#done), the bold end of "Your candle is lit again."
  'chapterDone.litDays': { day: '{s} days.', spooky: '{s} nights.' }, // index.html:783

  // Exchange_Screen (#exchange)
  'exchange.title': { day: 'Exchange', spooky: 'Bargains' }, // index.html:1224 (and the board heading, 1216)
  'exchange.lead': {
    day: 'Swap the paper books you own with other readers. One of yours for one of theirs.',
    spooky: 'Trade the books you own in the flesh. One of yours for one of theirs.',
  }, // index.html:1225

  // Add_Paper_Screen (#addpaper)
  'addPaper.bookplateFine': {
    day: "Your bookplate goes in the book. After a swap the next reader's goes beside it.",
    spooky: 'Your plate goes in the book. Whoever takes it pastes theirs over your name.',
  }, // index.html:1285

  // Swap_Offer_Screen (#swapoffer)
  'swapOffer.title': { day: 'An offer', spooky: 'A bargain' }, // index.html:1350
  'swapOffer.pickHeading': { day: 'Pick one of theirs', spooky: 'Name your price' }, // index.html:1359
  'swapOffer.accept': { day: 'Agree to the swap', spooky: 'Strike the bargain' }, // index.html:1367

  // Swap_Done_Screen (#swapdone)
  'swapDone.title': { day: 'Swap agreed', spooky: 'Bargain struck' }, // index.html:1381
  'swapDone.stampAgreed': { day: 'Agreed', spooky: 'Bound' }, // index.html:1394
  'swapDone.stampExchanged': { day: 'Exchanged', spooky: 'Sealed' }, // app.js:593, after both hand-overs

  // Swap_Chat_Screen (#swapchat), the system line
  'swapChat.systemLine': {
    day: 'This chat is for arranging the swap. Propose a time and place with the calendar button. It closes a week after the books change hands.',
    spooky:
      'This chat is for the bargain alone. Name a time with the calendar. It falls silent a week after the books change hands.',
  }, // index.html:1420

  // Delete_Sheet (#account #delSheet)
  'deleteSheet.title': { day: 'Delete your account?', spooky: 'Burn the card?' }, // index.html:1668
});
