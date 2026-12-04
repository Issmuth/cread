/**
 * The Library group's own strings: the Library_Screen (#library), the Shelf_Screen (#shelf), the
 * Drawer_Screen (#drawer) and the Book_Screen (#book). The plates, drawer names, the Finished heading
 * and the Short reads lead change after dark and live in `nightWordings.ts`. Each comment names the
 * Prototype source; numbers the screens compute are placeholders.
 */
import { defineCopy } from '../define';

export const library = defineCopy({
  // Library_Screen (#library)
  'library.title': { day: 'Library' }, // index.html:438
  // the Prototype's "Search 70,000 books" promised a catalogue the launch does not have (device review)
  'library.searchPlaceholder': { day: 'Search the catalogue' }, // index.html:439
  'library.searchLabel': { day: 'Search books' }, // index.html:439 aria-label
  'library.faceoutLabel': { day: '{title}, {pct} percent read' }, // index.html:442-444 img alt
  'library.readingPlate': { day: 'Reading · {n}' }, // index.html:446
  'library.addBook': { day: 'Add a book' }, // index.html:451, 484 aria-label
  'library.catalogue': { day: 'Catalogue' }, // index.html:464
  'library.drawerCount': { day: '{n} drawers' }, // index.html:464 ("6 drawers")
  // The Library_Screen's two tabs (UI review, screen 15): the User's own books, and Cread's
  'library.tabs': { day: 'Library section' },
  'library.tabMine': { day: 'My shelf' },
  'library.tabExplore': { day: 'Explore' },

  // Shelf_Screen (#shelf)
  'shelf.upNextTitle': { day: 'Up next', spooky: 'Waiting' }, // Requirement 32.1, as the plate "Waiting · 10"
  'shelf.viewLabel': { day: 'Show the books as' }, // index.html:486 aria-label
  'shelf.viewSpines': { day: 'Spines' }, // index.html:486
  'shelf.viewCovers': { day: 'Covers' }, // index.html:486
  'shelf.sortNewest': { day: 'Newest' }, // app.js:362 SORTS
  'shelf.sortAuthor': { day: 'Author' }, // app.js:362 SORTS
  'shelf.sortTitle': { day: 'Title' }, // app.js:362 SORTS
  'shelf.orderNewest': { day: 'the newest first' }, // app.js:362 SORTS
  'shelf.orderAuthor': { day: 'by author, A to Z' }, // app.js:362 SORTS
  'shelf.orderTitle': { day: 'by title, A to Z' }, // app.js:362 SORTS
  'shelf.sortLabel': { day: 'Sorted {order}. Change the order' }, // app.js:417
  'shelf.note': { day: '{n} books, {order}.' }, // app.js:411
  'shelf.noteOne': { day: '1 book.' }, // a shelf of one has no order to name (device review, 30 Nov)
  'shelf.coverLabel': { day: '{title}, {author}' }, // app.js:389 img.alt
  'shelf.featuredLead': { day: 'Picked by the Cread librarians.' }, // where the featured books come from
  // the whole catalogue as one shelf, from the Explore tab (user, 4 Dec)
  'library.allBooks': { day: 'Browse all books', spooky: 'Browse every tome' },
  'shelf.catalogueLead': { day: 'Every book in the Cread catalogue.', spooky: 'Every tome in the Cread crypt.' },
  'shelf.catalogueSearch': { day: 'Search by title or author' },
  'shelf.catalogueNone': { day: 'No book in the catalogue matches “{q}”.' },
  'shelf.clearSearch': { day: 'Clear the search' },

  // Drawer_Screen (#drawer)
  'drawer.searchTitle': { day: '“{q}”' }, // app.js:552
  'drawer.searchLead': { day: '{n} cards match. Shortest first.' }, // app.js:552
  'drawer.searchLeadOne': { day: '1 card matches.' },
  'drawer.emptyTitle': { day: 'An empty drawer', spooky: 'An empty drawer' },
  'drawer.empty': { day: 'Nothing is filed in this drawer yet.' }, // UI review: an empty drawer or search
  'drawer.cardHead': { day: '{drawer} · {mm} MIN' }, // index.html:505 .lc-head
  'drawer.cardBy': { day: '{author} · {year}' }, // index.html:505
  'drawer.cardFootOne': { day: '{pages} pages · {c} checkpoint' }, // index.html:505 .ic-foot
  'drawer.cardFootMany': { day: '{pages} pages · {c} checkpoints' }, // index.html:508 .ic-foot
  'drawer.addToShelf': { day: 'Add to shelf' }, // index.html:505
  'drawer.onYourShelf': { day: 'On your shelf' }, // index.html:505 data-done

  // Book_Screen (#book)
  'book.title': { day: 'Book' }, // index.html:525
  'book.coverLabel': { day: 'Cover of {title}' }, // app.js:694
  'book.by': { day: '{author} · {year}' }, // app.js:695
  'book.sizeOne': { day: '{pages} pages · about {h} hour' }, // app.js:696
  'book.sizeMany': { day: '{pages} pages · about {h} hours' }, // app.js:696
  'book.checkpointOne': { day: '{c} checkpoint' }, // app.js:696
  'book.checkpointMany': { day: '{c} checkpoints, one every 20 pages' }, // app.js:696
  'book.barLabel': { day: '{pct} percent read' }, // app.js:698
  'book.statePage': { day: 'Page {page} of {pages}' }, // app.js:699
  'book.stateFinished': { day: 'Finished' }, // app.js:699
  'book.stateUpNext': { day: 'On your Up next' }, // app.js:699
  'book.stateCatalogue': { day: 'In the catalogue' }, // app.js:699
  'book.continueAt': { day: 'Continue at page {page}' }, // app.js:700
  'book.readAgain': { day: 'Read it again' }, // app.js:700
  'book.startReading': { day: 'Start reading' }, // app.js:700
  'book.notBundled': { day: "This book's text is not in this build yet." }, // Requirement 34.8
  'book.startRace': { day: 'Start a race' }, // index.html:531
  'book.dailyParts': { day: 'Daily parts' }, // app.js:702
  // The Daily parts switch (UI review): a part the size of the daily goal, each morning
  'book.dailyPartsDetail': { day: '{n} pages each morning at {time}, from where you stopped' },
  'book.contents': { day: 'Contents' }, // the reading book's second button
  'book.shareText': { day: 'I finished {title} by {author} on Cread.' }, // the Book_Screen's "Share my card"
  'book.offUpNext': { day: 'Off Up next' }, // app.js:702
  'book.offUpNextDone': { day: 'Taken off Up next' }, // app.js:702
  'book.shareCard': { day: 'Share my card' }, // app.js:702
  'book.shareCardDone': { day: 'Card copied to share' }, // app.js:702
  'book.addUpNext': { day: 'Add to Up next' }, // app.js:702
  'book.addUpNextDone': { day: 'On your Up next' }, // app.js:702
  'book.borrowTitle': { day: 'Borrowed before you' }, // index.html:533
  'book.borrowFriendsOne': { day: '{n} friend' }, // index.html:533 ("2 friends")
  'book.borrowFriendsMany': { day: '{n} friends' }, // index.html:533
  'book.borrowHead': { day: 'DATE · BORROWER' }, // index.html:535
  'book.borrowDone': { day: '{name}, done in {days} days' }, // index.html:537
  'book.borrowStopped': { day: '{name}, to p. {page}' }, // index.html:538
  'book.borrowAt': { day: '{name}, at page {page}' }, // index.html:539
  'book.borrowYou': { day: 'You' }, // index.html:539
  'book.aboutTitle': { day: 'About the book' }, // index.html:546
});
