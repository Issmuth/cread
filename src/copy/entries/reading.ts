/**
 * The reading screens: Reader (#reader, with the hunt bar and the Dictionary_Sheet), Reader_Menu
 * (#menu), Book_Search (#booksearch), Contents (#contents) and Aids (#aids), design/index.html lines
 * 560-724, and app.js lines 151-210 and 622-632. The Book_Search locked title, which changes after
 * dark, is `bookSearch.lockedTitle` in nightWordings.ts.
 *
 * Numbers the screens compute are placeholders; with the Prototype's sample values each entry reads
 * as the Prototype. Entries marked "Copy_Table line" have no Prototype text: the requirement asks for
 * a line and gives its meaning.
 */
import { defineCopy } from '../define';

export const reading = defineCopy({
  // Reader_Screen (#reader)
  'reader.footCheckpoint': { day: 'Checkpoint in {k} pages' }, // index.html:576
  // the book's text while it is downloaded (first open of a book the app does not carry), and when it cannot be
  'reader.loadingTitle': { day: 'Fetching the book', spooky: 'Summoning the pages' },
  'reader.loading': { day: 'The text comes down once, then stays on this phone.' },
  'reader.unavailableTitle': { day: 'This book did not open', spooky: 'The pages will not come' },
  'reader.unavailable': { day: 'Its text could not be fetched. Check your connection and try again.' },
  'reader.footCheckpointLabel': { day: 'Checkpoint in {k} pages. Go to the checkpoint' }, // index.html:576 aria-label
  // counted to the end of the page on screen, so a checkpoint on it is here, not "in 4 pages" (device review)
  'reader.footCheckpointHere': { day: 'Checkpoint on this page' },
  'reader.footCheckpointOne': { day: 'Checkpoint in 1 page' },
  'reader.footCheckpointGo': { day: 'Go to the checkpoint' },
  'reader.percent': { day: '{p}%' }, // index.html:576
  // the page on screen, beside the percentage (device review, 30 Nov: "there's no page number")
  'reader.pageAndPercent': { day: 'p. {n} · {p}%' },
  'reader.pageLabel': { day: 'Page {n} of {of}, {p} percent read' },
  // the goal-met moment (GoalLit, device review 30 Nov); {days} is chapterDone.litDays
  'reader.goalLitTitle': { day: 'Goal met', spooky: 'The candle burns' },
  'reader.goalLitLine': { day: 'Your candle is lit. <b>{days}</b>', spooky: 'Your candle burns on. <b>{days}</b>' },
  'reader.goalLitLabel': { day: 'Goal met. Your candle is lit, {s} day streak' },
  // the gate's leaf: the page after an unpassed checkpoint (device review, 30 Nov)
  'reader.gateTitle': { day: 'Checkpoint', spooky: 'The séance' },
  'reader.gatePage': { day: 'Page {p}' },
  'reader.gateLine': { day: 'Answer to read on.', spooky: 'Answer the author to read on.' },
  // a quest finished while reading (QuestDone, device review 30 Nov)
  'reader.questDone': { day: 'Quest complete', spooky: 'Quest fulfilled' },
  'reader.questDoneLabel': { day: 'Quest complete: {quest}' },
  'reader.paceLabel': { day: 'You are at {p} percent. {ahead}, {behind}.' }, // index.html:577 aria-label
  'reader.paceAhead.0': { day: 'No reader is ahead' },
  'reader.paceAhead.1': { day: 'One reader is ahead' }, // index.html:577
  'reader.paceAhead.n': { day: '{n} readers are ahead' },
  'reader.paceBehind.0': { day: 'none are behind' },
  'reader.paceBehind.1': { day: 'one is behind' },
  'reader.paceBehind.n': { day: '{n} are behind' }, // index.html:577 ("two are behind")
  'reader.count.2': { day: 'two' },
  'reader.count.3': { day: 'three' },
  'reader.count.4': { day: 'four' },
  'reader.count.5': { day: 'five' },
  'reader.count.6': { day: 'six' },
  'reader.count.7': { day: 'seven' },
  'reader.count.8': { day: 'eight' },
  'reader.count.9': { day: 'nine' },
  'reader.nextPage': { day: 'Next page' }, // 37.3
  // any word opens the Word_Sheet with a long press; screen readers get one action per word (decision I84)
  'reader.lookUp': { day: 'Look up {word}' },
  'reader.previousPage': { day: 'Previous page' }, // 37.3
  'reader.ghostLabel': { day: 'Margin note from {name}' }, // index.html:567 aria-label
  'reader.noteHead': { day: '{name} · on this line' }, // index.html:568
  'reader.hunt.eyebrow': { day: "This week's hunt" }, // index.html:574
  'reader.hunt.prompt': { day: '{clue} Tap the sentence.' }, // index.html:574
  'reader.hunt.back': { day: 'Back to quests' }, // index.html:574
  'reader.hunt.eyebrowIn': { day: "This week's hunt · {place}" }, // the line's chapter (user review, 30 Nov)
  'reader.hunt.search': { day: 'Search' },
  // after a find the hunt moves on to the week's next line (user review, 30 Nov)
  'reader.hunt.foundOf': { day: 'Found! {n} of {total} lines this week.' },
  'reader.hunt.foundLater': { day: 'Found! {n} of {total}. The next line is further on: read on, then find it on Quests.' },
  'reader.hunt.foundAll': { day: "Found! That's all {total} lines this week.", spooky: 'Found! All {total} lines are unearthed this week.' },
  'reader.hunt.next': { day: 'Next line' },
  // the found-line moment (HuntFound, user review 30 Nov)
  'reader.hunt.celebrate': { day: 'Line found!', spooky: 'Unearthed!' },
  'reader.hunt.celebrateCount': { day: '{n} of {total} lines this week' },
  'reader.hunt.celebrateAll': { day: 'Hunt complete!', spooky: 'The hunt is over!' },
  'reader.hunt.celebrateAllLine': { day: 'All {total} lines found this week' },
  'reader.hunt.searchLabel': { day: 'Search the book for the words of the line' },
  'reader.hunt.notSaved': { day: 'That find was not saved. Tap the sentence to try again.' }, // Copy_Table line (29.12)

  // Dictionary_Sheet (#dict)
  'dict.label': { day: 'Dictionary' }, // index.html:579 aria-label
  'dict.hear': { day: 'Hear the word' }, // index.html:580
  'dict.close': { day: 'Close dictionary' }, // index.html:580
  // the context is the sentence around the long-pressed word (backend decision I84)
  'dict.here': { day: 'On this page:' }, // index.html:583
  'dict.looking': { day: 'Looking it up…' },
  'dict.none': { day: 'No definition for this word yet. You can still save it.' },
  'dict.offline': { day: 'The dictionary cannot be reached right now.' },
  'dict.save': { day: 'Save word for review' }, // index.html:584
  'dict.saved': { day: 'Saved. Back tomorrow as a card' }, // app.js:164, 172

  // Reader_Menu_Screen (#menu)
  'readerMenu.close': { day: 'Close the book' }, // index.html:595
  'readerMenu.search': { day: 'Search in the book' }, // index.html:596
  'readerMenu.aids': { day: 'Reading aids' }, // index.html:596
  'readerMenu.about': { day: 'About this book' }, // index.html:596
  'readerMenu.backToPage': { day: 'Back to the page' }, // index.html:600
  'readerMenu.pageOf': { day: 'Page {p} of {P}' }, // index.html:604
  'readerMenu.contents': { day: 'Contents' }, // index.html:613
  'readerMenu.notes': { day: 'Notes · {n}' }, // index.html:614
  'readerMenu.words': { day: 'Words · {n}' }, // index.html:615
  'readerMenu.hunt': { day: 'Hunt' }, // index.html:616
  'readerMenu.goToLead': { day: 'Page {n} of {pages} · ' }, // opens the Go_To_Sheet (user review, 30 Nov)
  'readerMenu.goTo': { day: 'Go to' },
  'readerMenu.goToLabel': { day: 'Page {n} of {pages}. Go to a page or chapter' },
  'readerMenu.nextLead': { day: 'Checkpoint in ' }, // index.html:618
  'readerMenu.nextPages': { day: '{k} pages' }, // index.html:618
  'readerMenu.trackBoth': { day: 'Race positions: {ahead} ahead of you, {behind} behind' }, // index.html:608 aria-label
  'readerMenu.trackAhead': { day: 'Race positions: {ahead} ahead of you' },
  'readerMenu.trackBehind': { day: 'Race positions: {behind} behind you' },
  'reading.and': { day: '{a} and {b}' }, // index.html:608 ("PixelPioneer and Marlow_reads")
  'reading.list': { day: '{a}, {b}' },

  // Book_Search_Screen (#booksearch)
  // Go_To_Sheet: skip to a page or chapter (user review, 30 Nov)
  'goTo.title': { day: 'Go to' },
  'goTo.open': { day: 'Go to a page or chapter' },
  'goTo.allOpen': { day: 'You are on page {page} of {pages}.' },
  'goTo.someOpen': { day: 'You are on page {page} of {pages}. Pages 1 to {limit} are the ones you have read.' },
  'goTo.page': { day: 'Page' },
  'goTo.chapter': { day: 'Chapter' },
  'goTo.pageLabel': { day: 'Page, 1 to {limit}' },
  'goTo.go': { day: 'Go' },
  'goTo.goPage': { day: 'Go to page {n}' },
  'goTo.pastEnd': { day: 'The book has {pages} pages.' },
  'goTo.notRead': { day: 'You have not read page {n} yet. You can go up to page {limit}.', spooky: 'Page {n} is still in the dark. You can go up to page {limit}.' },
  'goTo.wrong': { day: 'Type a page from 1 to {limit}.' },
  'goTo.chapterN': { day: 'Chapter {n}' },
  'goTo.chapterRow': { day: '{name}, page {page}' },
  'goTo.pageShort': { day: 'p. {page}' },
  'goTo.here': { day: 'Reading' },
  'goTo.shut': { day: '{n} more chapters open as you read' },
  'goTo.shutOne': { day: '1 more chapter opens as you read' },
  'bookSearch.title': { day: 'Search the book' }, // index.html:627
  'bookSearch.field': { day: 'Search in {title}' }, // index.html:628 aria-label
  // opened for the weekly hunt (user review, 30 Nov)
  'bookSearch.huntTitle': { day: 'Search for the line' },
  'bookSearch.huntLead': { day: '“{clue}” Remember any of its words? Type them, then tap the line on its page.' },
  'bookSearch.lead': { day: '{n} places up to page {p}.' }, // index.html:629
  'bookSearch.lockedLine': { day: 'They appear as you reach them.' }, // index.html:636
  'bookSearch.partChapter': { day: 'Part {part}, chapter {chapter}' }, // index.html:631
  'bookSearch.chapter': { day: 'Chapter {chapter}' },
  'bookSearch.part': { day: 'Part {part}' },
  'bookSearch.ellipsis': { day: '…' }, // index.html:631

  // Contents_Screen (#contents)
  'contents.title': { day: 'Contents' }, // index.html:647
  'contents.show': { day: 'Show' }, // index.html:648 aria-label
  'contents.chapters': { day: 'Chapters' }, // index.html:648
  'contents.notesTab': { day: 'Notes · {n}' }, // index.html:648
  'contents.wordsTab': { day: 'Words · {n}' }, // index.html:648
  'contents.part': { day: 'Part {n}' }, // index.html:651
  'contents.partsRange': { day: 'Parts {a} to {b}' }, // index.html:666
  'contents.partDone': { day: '{c} chapters · {k} of {m} checkpoints passed' }, // index.html:651
  'contents.partRead': { day: '{r} of {c} chapters read' }, // index.html:654
  'contents.chapter': { day: 'Chapter {n}' }, // index.html:656
  'contents.chapterPage': { day: 'Page {p}' }, // index.html:658
  'contents.chapterPassed': { day: 'Page {p} · checkpoint passed' }, // index.html:656
  'contents.chapterHere': { day: 'You are on page {p} · checkpoint at {c}' }, // index.html:657
  'contents.chapterHereNoCheckpoint': { day: 'You are on page {p}' },
  'contents.pages': { day: '{n} pages' }, // index.html:666
  'contents.lastPage': { day: 'The last page' }, // index.html:667
  'contents.lastPageLine': { day: 'Page {P} · the book is stamped on your card' }, // index.html:667
  'contents.you': { day: 'You' }, // index.html:673
  'contents.notePage': { day: ' · page {p}' }, // index.html:672
  'contents.notesWait': { day: '{n} notes wait past page {p}' }, // index.html:676
  'contents.notesWaitLine': { day: 'They open when you reach the page they were written on.' }, // index.html:676
  'contents.leaveNote': { day: 'Leave a note on page {p}' }, // index.html:677
  'contents.wordDueToday': { day: 'Page {p} · due today' }, // index.html:681
  'contents.wordDue': { day: 'Page {p} · due {date}' },

  // Aids_Screen (#aids)
  'readingAids.label': { day: 'Reading aids' }, // index.html:701 aria-label
  'readingAids.typeface': { day: 'Typeface' }, // index.html:702
  'readingAids.literata': { day: 'Literata' }, // index.html:704
  'readingAids.atkinson': { day: 'Atkinson' }, // index.html:705
  'readingAids.lexend': { day: 'Lexend' }, // index.html:706
  'readingAids.size': { day: 'Text size' }, // index.html:708
  'readingAids.smaller': { day: 'Smaller text' }, // index.html:709
  'readingAids.larger': { day: 'Larger text' }, // index.html:709
  'readingAids.sizeValue': { day: '{s} pt' }, // index.html:709
  'readingAids.spacing': { day: 'Spacing' }, // index.html:710
  'readingAids.tight': { day: 'Tight' }, // index.html:712
  'readingAids.normal': { day: 'Normal' }, // index.html:712
  'readingAids.wide': { day: 'Wide' }, // index.html:712
  'readingAids.paper': { day: 'Paper' }, // index.html:714
  // Daily parts for the current book, with the morning time (UI review)
  'readingAids.dailyParts': { day: 'Daily parts' },
  'readingAids.partsOff': { day: 'Off' },
  'readingAids.parchment': { day: 'Aged' }, // index.html:716
  'readingAids.night': { day: 'Night' }, // index.html:716
  'readingAids.contrast': { day: 'Sharp' }, // index.html:716
  'readingAids.lineFocus': { day: 'Line focus' }, // index.html:719
  'readingAids.readAloud': { day: 'Read aloud' }, // index.html:720
  'readingAids.summary': { day: '{face}, {spacing}' }, // index.html:1575 ("Literata, normal")
  'readingAids.spacingWord.tight': { day: 'tight' },
  'readingAids.spacingWord.normal': { day: 'normal' }, // index.html:1575
  'readingAids.spacingWord.wide': { day: 'wide' },
  'readingAids.preview1': {
    day: 'This was not because he was cowardly and abject, quite the contrary; but for some time past he had been in an overstrained irritable condition, verging on hypochondria. He had become so completely absorbed in himself, and isolated from his fellows that he dreaded meeting, not only his landlady, but anyone at all.',
  }, // index.html:696
  'readingAids.preview2': {
    day: 'He was crushed by poverty, but the anxieties of his position had of late ceased to weigh upon him. He had given up attending to matters of practical importance; he had lost all desire to do so.',
  }, // index.html:697
});
