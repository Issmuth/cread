/**
 * The checkpoint and session-end screens: Checkpoint (#checkpoint, screen 24), Write a checkpoint
 * (#write, 25), Chapter done (#done, 26), Book finished (#finished, 27) and Word review (#words, 28),
 * design/index.html lines 725-842, with the texts app.js sets (lines 212-226, 316-337, 554-561).
 * The Chapter_Done line that changes after dark is `chapterDone.litDays` in nightWordings.ts.
 *
 * A `<b>…</b>` marks the Prototype's bold run inside a line. Numbers the screens compute are
 * placeholders; with the Prototype's sample values each entry reads as the Prototype. Entries marked
 * "Copy_Table line" have no Prototype text: the requirement asks for a line and gives its meaning.
 */
import { defineCopy } from '../define';

export const progress = defineCopy({
  // Checkpoint_Screen (#checkpoint)
  'checkpoint.backToPage': { day: 'Back to the page' }, // index.html:730 aria-label
  'checkpoint.title': { day: 'Checkpoint at page {p}' }, // index.html:731
  'checkpoint.readAloud': { day: 'Read the question aloud' },
  'checkpoint.stopReading': { day: 'Stop reading aloud' },
  'checkpoint.setBy': { day: '{title} · set by {name}' }, // index.html:731
  'checkpoint.stakeAhead': {
    day: '<b>{name} is {d} pages ahead.</b> Answer right and the pages you read past this gate count in the race.',
  }, // index.html:734
  'checkpoint.stakeLead': {
    day: '<b>You lead the race.</b> Answer right and the pages you read past this gate count in the race.',
  }, // Copy_Table line (43.1, no reader ahead), index.html:734
  'checkpoint.stakeAheadOne': {
    day: '<b>{name} is 1 page ahead.</b> Answer right and the pages you read past this gate count in the race.',
  }, // Copy_Table line (43.1, a gap of one page), index.html:734
  'checkpoint.stakeThrough': { day: '<b>Through the gate.</b> Your {n} pages past it count: {name} is {d} ahead now.' }, // app.js:220
  'checkpoint.stakeThroughOne': { day: '<b>Through the gate.</b> Your 1 page past it counts: {name} is {d} ahead now.' }, // Copy_Table line (43.2), app.js:220
  'checkpoint.stakeThroughNone': { day: '<b>Through the gate.</b> {name} is {d} ahead now.' }, // Copy_Table line (43.2, no page past the gate yet)
  'checkpoint.stakeThroughLead': { day: '<b>Through the gate.</b> Your {n} pages past it count.' }, // Copy_Table line (43.2, no reader ahead)
  'checkpoint.stakeThroughLeadOne': { day: '<b>Through the gate.</b> Your 1 page past it counts.' }, // Copy_Table line (43.2, no reader ahead)
  'checkpoint.stakeThroughLeadNone': { day: '<b>Through the gate.</b> You lead the race.' }, // Copy_Table line (43.2, no reader ahead, no page past the gate yet)
  'checkpoint.trackLabel': { day: 'You are at the checkpoint, {name} well past it' }, // index.html:735 aria-label
  'checkpoint.trackLabelLead': { day: 'You are at the checkpoint' }, // Copy_Table line (43.1, no reader ahead)
  'checkpoint.portrait': { day: 'Portrait of {author}' }, // index.html:741 alt
  'checkpoint.answers': { day: 'Answers' }, // index.html:745 aria-label
  'checkpoint.letter.0': { day: 'A' }, // index.html:746
  'checkpoint.letter.1': { day: 'B' }, // index.html:747
  'checkpoint.letter.2': { day: 'C' }, // index.html:748
  'checkpoint.answerLabel': { day: '{letter} {answer}' }, // index.html:746-748, the button's name
  'checkpoint.foot': { day: 'A miss costs no XP. It opens the page that holds the answer.' }, // index.html:750
  'checkpoint.rightFoot': { day: '<b>+{xp} XP.</b> Your pages past the gate count again.' }, // app.js:217
  'checkpoint.keepReading': { day: 'Keep reading' }, // app.js:217
  'checkpoint.miss': { day: 'Not that. Page {q} has it. Read it again and come back to me.' }, // app.js:223
  'checkpoint.missFoot': { day: 'No XP lost.' }, // app.js:224
  'checkpoint.reread': { day: 'Reread page {q}' }, // app.js:224
  // Write_Screen (#write)
  'write.title': { day: 'Write a checkpoint' }, // index.html:762
  'write.pages': { day: 'Pages {a} to {b}' }, // index.html:763, app.js:558
  'write.pagesSub': { day: 'Both readers still have to pass them' }, // index.html:763
  'write.change': { day: 'Change' }, // index.html:763
  'write.question': { day: 'Question' }, // index.html:764
  'write.right': { day: 'Right answer' }, // index.html:765
  'write.wrong': { day: 'Two wrong answers' }, // index.html:766
  'write.secondWrong': { day: 'Second wrong answer' }, // index.html:767 aria-label
  'write.found': { day: '<b>Checked against the text.</b> The answer is on page {q} and only one option matches it.' }, // index.html:768, app.js:559
  'write.notFound': { day: '<b>No answer on these pages.</b> Change the question or the pages before it can be set.' }, // app.js:559
  // The author's face asks it on the stage, but the question is the User's (UI review): no "voice" wording
  'write.asked': { day: 'Set by <b>you</b> for {readers}.' }, // index.html:769
  'write.and': { day: '{a} and {b}' }, // index.html:769 ("PixelPioneer and Marlow_reads")
  'write.list': { day: '{a}, {b}' }, // Copy_Table line (44.1, three readers or more behind)
  'write.set': { day: 'Set the checkpoint at page {b}' }, // index.html:770, app.js:560
  'write.nothingToSet': { day: 'Nothing to set yet' }, // app.js:560
  // The Races_Screen's "Set a checkpoint" panel once one is set (44.8)
  'write.setDone': {
    day: '<b>Checkpoint set at page {b}.</b> {readers} meet it on their way. Their pages past it count once they answer.',
  }, // app.js:836
  'write.setDoneOne': {
    day: '<b>Checkpoint set at page {b}.</b> {readers} meets it on their way. Their pages past it count once they answer.',
  }, // Copy_Table line (44.8, one reader behind), app.js:836
  'write.another': { day: 'Write another' }, // app.js:837
  // Chapter_Done_Screen (#done)
  // The morning Daily parts notification (UI review)
  'dailyPart.notifyTitle': { day: 'Cread · {time}' },
  'dailyPart.notifyBody': { day: "Today's part of {title} is waiting." }, // a morning notification: no night wording
  // The end of a read-along entry (UI review), on the Chapter_Done_Screen
  'entryDone.title': { day: 'Entry done' },
  'entryDone.next': { day: 'The next entry opens on <b>{day} {month}</b>.' },
  'entryDone.allRead': { day: 'You have read every entry that is open.' },
  'entryDone.back': { day: 'Back to the read-along' },
  // The end of today's daily part (UI review), on the Chapter_Done_Screen
  'partDone.title': { day: "Today's part done", spooky: "Tonight's part done" },
  'partDone.keepReading': { day: 'Keep reading' },
  'chapterDone.title': { day: 'Chapter {n} done' }, // index.html:782
  'chapterDone.lit': { day: 'Your candle is lit again. <b>{days}</b>' }, // index.html:783, {days} is chapterDone.litDays
  'chapterDone.litDayOne': { day: '1 day.', spooky: '1 night.' }, // Copy_Table line (45.2, a streak of one), index.html:783
  'chapterDone.pagesLeft': { day: '{k} pages left today' }, // Copy_Table line (45.3)
  'chapterDone.pageLeft': { day: '1 page left today' }, // Copy_Table line (45.3)
  'chapterDone.pagesToday': { day: 'Pages today' }, // index.html:785
  'chapterDone.readingTime': { day: 'Reading time' }, // index.html:785
  'chapterDone.minutes': { day: '{m} min' }, // index.html:785
  'chapterDone.checkpoints': { day: 'Checkpoints passed' }, // index.html:786
  'chapterDone.ofCount': { day: '{a} of {b}' }, // index.html:786
  'chapterDone.xp': { day: 'XP earned' }, // index.html:786
  'chapterDone.xpValue': { day: '+{xp}' }, // index.html:786
  'chapterDone.questReadGoal': { day: 'Read {n} pages' }, // index.html:789
  'chapterDone.questPassCheckpoint': { day: 'Pass one checkpoint' }, // index.html:790
  'chapterDone.questReadTogether': { day: 'Read {n} pages with {name}' }, // index.html:284
  'chapterDone.questDone': { day: 'Quest done' }, // index.html:789-790
  'chapterDone.behind': { day: '{d} pages behind {name}' }, // index.html:791
  'chapterDone.behindOne': { day: '1 page behind {name}' }, // Copy_Table line (45.1, a gap of one page)
  'chapterDone.itWas': { day: 'It was {d0}' }, // index.html:791
  'chapterDone.next': { day: 'Read chapter {n}' }, // index.html:793
  'chapterDone.stop': { day: 'Stop for today' }, // index.html:793
  // Finished_Screen (#finished)
  'finished.title': { day: 'You finished it' }, // index.html:803
  'finished.head': { day: 'CREAD LENDING LIBRARY' }, // index.html:805
  'finished.borrowed': { day: 'Borrowed {date}' }, // index.html:806
  'finished.pagesIn': { day: '{P} pages in {d} days' }, // index.html:807
  'finished.pagesInOne': { day: '{P} pages in 1 day' }, // Copy_Table line (45.6)
  'finished.checkpoints': { day: '{a} of {b} checkpoints passed' }, // index.html:807
  'finished.racePlace': { day: '{place} of {n} in the race' }, // index.html:807
  'finished.stamp': { day: 'Finished {date}' }, // index.html:808
  'finished.sealEarned': { day: 'New wax seal: {name}' }, // index.html:810
  'finished.seal.russianNovels1': { day: 'Russian novels I' }, // index.html:810
  'finished.seal.russianNovels1Next': { day: 'Two more books from the drawer earn the second seal.' }, // index.html:810
  'finished.seal.books5': { day: '5 books' }, // index.html:1535 (#seals)
  'finished.seal.books5Next': { day: 'Five more books earn the next seal.' }, // Copy_Table line (45.7)
  'finished.seal.books10': { day: '10 books' }, // index.html:1535 (#seals)
  'finished.seal.books10Next': { day: 'Fifteen more books earn the next seal.' }, // Copy_Table line (45.7)
  'finished.seal.books25': { day: '25 books' }, // index.html:1535 (#seals)
  'finished.seal.books25Next': { day: 'That is the last seal for finished books.' }, // Copy_Table line (45.7)
  'finished.share': { day: 'Share my card' }, // index.html:811
  'finished.shareDone': { day: 'Card copied to share' }, // index.html:811 data-done
  'finished.shareText': { day: 'I finished {title} by {author} on Cread: {P} pages in {d} days.' }, // Copy_Table line (45.8)
  'finished.nextBook': { day: 'Pick the next book' }, // index.html:811
  'finished.leaveNote': { day: 'Leave a note on the last page' }, // index.html:811
  'finished.noteLeft': { day: 'Your note is on the last page' }, // app.js:585
  // Words_Screen (#words)
  'words.title': { day: 'Words' }, // index.html:820
  'words.count': { day: 'Card {i} of {n}' }, // index.html:821, app.js:324
  'words.tap': { day: 'Tap to turn the card' }, // index.html:822
  'words.learning': { day: 'Still learning' }, // index.html:823
  'words.know': { day: 'I know it' }, // index.html:823
  'words.allReviewed': { day: 'All {n} reviewed' }, // app.js:332
  'words.backTomorrow': { day: '{k} words come back tomorrow. The rest in a week.' }, // app.js:333
  'words.backTomorrowOne': { day: '1 word comes back tomorrow. The rest in a week.' }, // app.js:333
  'words.allKnown': { day: 'Every word is known. They come back in a week.' }, // app.js:333
  'words.doneToday': { day: 'Done for today' }, // app.js:334
  'words.backToCard': { day: 'Back to your card' }, // app.js:335
  'words.again': { day: 'Review again' }, // app.js:335
  'words.nothingDue': { day: 'Nothing to review today.' }, // Copy_Table line (46.8)
  'words.saved': { day: 'Saved words' }, // index.html:825
  'words.dueToday': { day: '{n} due today' }, // index.html:825
  'words.where': { day: '{book}, page {p}' }, // index.html:827-829
});
