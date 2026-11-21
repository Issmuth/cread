/**
 * The onboarding setup steps: Card_Screen, Goal_Screen, Comfort_Screen, Room_Screen, Reminder_Screen and
 * First_Book_Screen (screens 04 to 09, design/index.html lines 90 to 236), and the Edit_Mode wordings of
 * `EDIT` and `setEdit()` (app.js:841-851). Same wording in both themes; the four wordings that change
 * after dark are in nightWordings.ts (`room.lead`, `reminder.notificationBody`, `firstBook.title`,
 * `firstBook.lead`). The lines the Prototype does not show come from the requirements named beside them.
 */
import { defineCopy } from '../define';

export const setup = defineCopy({
  // The step bar of every step (`.ob-top .bar` aria-label)
  'setup.stepLabel': { day: 'Step {i} of 6' }, // index.html:96, 124, 144, 163, 195, 214

  // Card_Screen (#card)
  'card.title': { day: 'Make your reader card' }, // index.html:97
  'card.editTitle': { day: 'Your reader card' }, // app.js:849
  'card.head': { day: 'CREAD LENDING LIBRARY' }, // index.html:99
  'card.readerNo': { day: 'Reader no. {number}' }, // index.html:100
  'card.memberSince': { day: 'Member since {date}' }, // index.html:100
  'card.admitted': { day: 'Admitted {date}' }, // index.html:101
  'card.noName': { day: 'your_name' }, // app.js:262
  'card.nameLabel': { day: 'Reader name' }, // index.html:103
  'card.nameShort': { day: 'At least 3 letters.' }, // app.js:260
  'card.nameTaken': { day: 'Another reader has this name.' }, // app.js:260
  'card.nameFree': { day: 'This name is free.' }, // index.html:103
  'card.faceLabel': { day: 'Face' }, // index.html:104
  'card.upload': { day: 'Upload a photo for your card' }, // index.html:106
  'card.face.coal': { day: 'Coal' }, // index.html:107
  'card.face.oxblood': { day: 'Oxblood' }, // index.html:108
  'card.face.moss': { day: 'Moss' }, // index.html:109
  'card.face.inkBlue': { day: 'Ink blue' }, // index.html:110
  'card.face.brass': { day: 'Brass' }, // index.html:111
  'card.face.russet': { day: 'Russet' }, // index.html:112
  'card.faceHintPick': { day: 'Pick a colour, or tap the camera to use a photo of your own.' }, // index.html:114
  'card.faceHintKept': { day: 'Your photo is kept. Tap it to put it back on the card.' }, // app.js:275
  // "Your photo is on the card. Tap it again to change it, or <button>take it off</button>." (app.js:273)
  'card.faceHintOn': { day: 'Your photo is on the card. Tap it again to change it, or ' },
  'card.faceHintTakeOff': { day: 'take it off' },
  'card.faceHintOnEnd': { day: '.' },
  // The tone switch under the face hint while the photo is the face (UI review, screen 04)
  'card.photoTone': { day: 'Tone my photo after dark', spooky: 'Tone my photo' },
  'card.photoToneDetail': { day: 'Sepia, like an old print.' },
  'card.submit': { day: 'Stamp my card' }, // index.html:115
  'card.save': { day: 'Save my card' }, // app.js:841

  // Goal_Screen (#goal)
  'goal.title': { day: 'How much will you read a day?' }, // index.html:125
  'goal.lead': { day: 'Pick small. You can raise it later.' }, // index.html:126
  'goal.pages': { day: '{n} pages' }, // index.html:128-131
  'goal.minutes8': { day: 'About 8 minutes' }, // index.html:128
  'goal.minutes15': { day: 'About 15 minutes' }, // index.html:129
  'goal.minutes30': { day: 'About 30 minutes' }, // index.html:130
  'goal.hour': { day: 'About an hour' }, // index.html:131
  'goal.light': { day: 'Light' }, // index.html:128
  'goal.steady': { day: 'Steady' }, // index.html:129
  'goal.serious': { day: 'Serious' }, // index.html:130
  'goal.devoted': { day: 'Devoted' }, // index.html:131
  'goal.say': { day: 'A 300-page classic takes {d} days at this pace.' }, // index.html:128-133 data-say
  'goal.submit': { day: 'Set my goal' }, // index.html:134
  'goal.save': { day: 'Save the goal' }, // app.js:841

  // Comfort_Screen (#comfort)
  'comfort.title': { day: 'Pick the page that reads best' }, // index.html:145
  'comfort.lead': { day: 'You can change every part of it from Aa while you read.' }, // index.html:146
  'comfort.classic': { day: 'Classic' }, // index.html:148
  'comfort.open': { day: 'Open' }, // index.html:149
  'comfort.guided': { day: 'Guided' }, // index.html:150
  'comfort.classicPreview': {
    day: 'Call me Ishmael. Some years ago, never mind how long precisely, I thought I would sail about a little.',
  }, // index.html:148
  'comfort.openPreview': { day: 'Call me Ishmael. Some years ago, never mind how long precisely.' }, // index.html:149
  // "Call me Ishmael. <mark>Some years ago, never mind</mark> how long precisely." (index.html:150)
  'comfort.guidedBefore': { day: 'Call me Ishmael.' },
  'comfort.guidedMark': { day: 'Some years ago, never mind' },
  'comfort.guidedAfter': { day: 'how long precisely.' },
  'comfort.hint': { day: 'Open widens the spacing. Guided adds line focus and read-aloud.' }, // index.html:152
  'comfort.submit': { day: 'Use this page' }, // index.html:153

  // Room_Screen (#room)
  'room.title': { day: 'Choose your reading room' }, // index.html:164
  'room.group': { day: 'Reading room' }, // index.html:166 aria-label
  'room.dayTitle': { day: 'By day' }, // index.html:171
  'room.dayDetail': { day: 'Parchment, candlelight and every kind of classic' }, // index.html:171
  'room.nightTitle': { day: 'After dark' }, // index.html:184
  'room.nightDetail': { day: 'Cobwebs, spiders, blood and horror picks' }, // index.html:184
  'room.cardLabel': { day: '{title}, {detail}' }, // Requirement 24.1: the title followed by the description
  'room.submit': { day: 'Keep this room' }, // index.html:187

  // Reminder_Screen (#reminder)
  'reminder.title': { day: 'When do you read?' }, // index.html:196
  'reminder.lead': { day: 'One reminder a day, at the time you choose.' }, // index.html:197
  'reminder.morning': { day: 'Morning' }, // index.html:199
  'reminder.morningHint': { day: 'With the first coffee' }, // index.html:199
  'reminder.midday': { day: 'Midday' }, // index.html:200
  'reminder.middayHint': { day: 'On a break' }, // index.html:200
  'reminder.evening': { day: 'Evening' }, // index.html:201
  'reminder.eveningHint': { day: 'Before bed' }, // index.html:201
  'reminder.notificationTitle': { day: 'Cread · {time}' }, // index.html:203
  'reminder.submit': { day: 'Turn on the reminder' }, // index.html:204
  'reminder.skip': { day: 'Skip the reminder' }, // index.html:204
  'reminder.save': { day: 'Save the reminder' }, // app.js:841
  'reminder.off': { day: 'Turn the reminder off' }, // app.js:848
  // Notification permission refused (24.10)
  'reminder.denied': { day: 'Notifications for Cread are off in the device settings.' },

  // First_Book_Screen (#firstbook)
  'firstBook.minutes': { day: '{m} min' }, // index.html:218-225
  'firstBook.start': { day: 'Start reading' }, // index.html:227
  'firstBook.browse': { day: 'Browse the whole library' }, // index.html:227
});
