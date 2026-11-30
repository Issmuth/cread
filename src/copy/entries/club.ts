/**
 * The Club group's own strings: the Club_Screen and Club_Sheet (#club), the Note_Screen (#note), the
 * Members_Screen (#members), the Find_Screen (#find), the New_Club_Screen (#newclub), the
 * Read_Along_Screen (#readalong) and the Friend_Screen and Friend_Sheet (#friend). The Prototype
 * words these screens the same in both themes (no `data-spooky` in the group). Each comment names
 * the Prototype source; numbers the screens compute are placeholders. Entries marked "Requirement"
 * have no Prototype wording of their own and follow the requirement's.
 */
import { defineCopy } from '../define';

export const club = defineCopy({
  // Club_Screen (#club)
  'club.sub': { day: 'Club of {n} · reading {title}' }, // index.html:1001
  'club.subTagline': { day: 'Club of {n} · {tagline}' }, // app.js:808-809 (`CLUBS[*].sub`)
  'club.pick': { day: 'Your clubs: {club}' }, // Requirement 50.1: the name opens the Club_Sheet
  'club.stackLabel': { day: 'The {n} members of {club}' }, // index.html:1002 aria-label
  'club.stackMore': { day: '+{k}' }, // index.html:1002
  'club.thisWeek': { day: 'This week' }, // index.html:1008
  'club.dueOnPace': { day: 'Due {day} · {k} of {n} readers on pace' }, // index.html:1008
  'club.trackLabel': { day: 'Club positions this week: {list}' }, // index.html:1010 aria-label
  'club.trackAt': { day: '{name} in chapter {c}' }, // index.html:1010 aria-label
  'club.trackYou': { day: 'you in chapter {c}' }, // index.html:1010 aria-label
  'club.tick': { day: 'Ch. {c}' }, // index.html:1017
  'club.nudgeLine': { day: '<b>{name}</b> has not read for {d} days.' }, // index.html:1018
  'club.sendNudge': { day: 'Send a nudge' }, // index.html:1018
  'club.nudgeSent': { day: 'Nudge sent' }, // Requirement 50.3
  'club.notes': { day: 'Margin notes' }, // index.html:1022
  'club.notesNote': { day: 'Up to your page' }, // index.html:1022
  'club.noteWhere': { day: '· ch. {c}, p. {p}' }, // index.html:1023
  'club.you': { day: 'You' }, // Requirement 51.5: "You · ch. {c}, p. {p}"
  'club.kudos': { day: 'Give kudos' }, // index.html:1023 aria-label
  'club.notesWait': { day: '{n} notes wait in chapter {c}' }, // index.html:1025
  'club.notesWaitOne': { day: '1 note waits in chapter {c}' }, // Requirement 50.4, one note
  'club.notesWaitLine': { day: 'They open when you reach the page they were written on.' }, // index.html:1025
  'club.leaveNote': { day: 'Leave a note at page {p}' }, // index.html:1026
  'club.noNotes': { day: 'No notes yet' }, // app.js:818
  'club.noNotesLine': { day: 'Notes appear here as members write them, each locked to its page.' }, // app.js:818
  'club.title': { day: 'Club' },
  'club.none': { day: 'You are not in a club yet' }, // Requirement 50.8
  // under it in the empty slip, and the screen's title over it (UI review)
  'club.noneLine': {
    day: 'A club reads together: read-alongs, a shared shelf and a place to meet. Join one or start your own.',
    spooky: 'A coven reads together in the dark. Join one or gather your own.',
  },
  // Club_Sheet (#clubSheet)
  'club.sheet': { day: 'Your clubs' }, // index.html:1031
  'club.reading': { day: 'reading {title}' }, // app.js:813 (the second part of `CLUBS[*].sub`)
  'club.start': { day: 'Start a club' }, // index.html:1033
  'club.find': { day: 'Find clubs to join' }, // index.html:1034
  'club.close': { day: 'Close' }, // index.html:1035

  // Note_Screen (#note)
  'note.title': { day: 'Margin note' }, // index.html:1045
  'note.where': { day: '{title}, page {p}' }, // index.html:1046
  'note.whereNow': { day: 'Chapter {c} · where you are now' }, // index.html:1046
  'note.whereLast': { day: 'The last page · you finished it' }, // Requirement 51.2: a note from the Finished_Screen
  'note.label': { day: 'Your note' }, // index.html:1048
  'note.lock': { day: 'Readers see it when they reach page {p}, not before.' }, // index.html:1048
  'note.lockFinish': { day: 'Readers see it when they finish the book.' }, // Requirement 51.2
  'note.who': { day: 'Who can read it' }, // index.html:1049
  'note.friends': { day: 'Friends' }, // index.html:1050
  'note.me': { day: 'Only me' }, // index.html:1050
  'note.race': { day: 'Race readers' }, // Requirement 51.2
  'note.everyone': { day: 'Everyone' }, // Requirement 51.2
  'note.post': { day: 'Leave the note' }, // index.html:1051

  // Members_Screen (#members)
  'members.lead': { day: '{n} readers on {title}. They meet on {day}s at the {place}.' }, // index.html:1063
  'members.leadPlace': { day: '{n} readers on {title}. They meet at the {place}.' }, // Requirement 52.1, no meeting day
  'members.leadNoPlace': { day: '{n} readers on {title}.' }, // Requirement 52.1, no meeting place
  'members.block': { day: 'Members' }, // index.html:1064
  'members.onPace': { day: '{k} of {n} on pace' }, // index.html:1064
  'members.founder': { day: 'Chapter {c} · started the club' }, // index.html:1067
  'members.statusOnPace': { day: 'Chapter {c} · on pace' }, // index.html:1068
  'members.quiet': { day: 'Chapter {c} · quiet for {d} days' }, // index.html:1071
  'members.behind': { day: 'Chapter {c} · {n} chapters behind' }, // index.html:1072
  'members.behindOne': { day: 'Chapter {c} · one chapter behind' }, // Requirement 52.2, one chapter
  'members.addFriend': { day: 'Add friend' }, // index.html:1068
  'members.requestSent': { day: 'Request sent' }, // index.html:1068 data-done
  'members.nudge': { day: 'Nudge' }, // index.html:1071
  'members.nudgeSent': { day: 'Nudge sent' }, // Requirement 52.2
  'members.club': { day: 'The club' }, // index.html:1076
  'members.meetsAt': { day: 'Meets at' }, // index.html:1078
  'members.meeting': { day: '{place}, {day}s {time}' }, // index.html:1078
  'members.notify': { day: 'Tell me about new notes' }, // index.html:1079
  'members.invite': { day: 'Invite a reader' }, // index.html:1080
  'members.inviteDone': { day: 'Invite link copied' }, // index.html:1080 data-done
  'members.findOther': { day: 'Find other clubs' }, // index.html:1081
  'members.leave': { day: 'Leave the club' }, // index.html:1082
  'members.leaveConfirm': { day: 'Tap again to leave {club}' }, // index.html:1082 data-confirm
  'members.leaveDone': { day: 'You have left {club}' }, // index.html:1082 data-done
  'members.placeNote': {
    day: '{founder} set the meeting place when starting the club. Members are offered it when two of them arrange a swap.',
  }, // index.html:1084

  // Find_Screen (#find)
  'find.title': { day: 'Find readers' }, // index.html:1096
  'find.friends': { day: 'Your friends' }, // index.html:1096 aria-label
  'find.search': { day: 'Search by reader name' }, // index.html:1097 placeholder
  'find.searchLabel': { day: 'Search readers' }, // index.html:1097 aria-label
  'find.know': { day: 'Readers you may know' }, // index.html:1099
  'find.inClub': { day: 'In {club} with you · {xp} XP' }, // index.html:1101
  'find.inLeague': { day: '{rank} this week · {xp} XP' }, // index.html:1102
  'find.found': { day: 'Readers named "{q}"' }, // Requirement 53.2: the search results
  'find.noneFound': { day: 'No reader has that name.' }, // Requirement 53.2: no result
  'find.copyLink': { day: 'Copy my invite link' }, // index.html:1104
  'find.linkCopied': { day: 'Link copied' }, // index.html:1104 data-done
  'find.clubs': { day: 'Clubs open to join' }, // index.html:1107
  'find.clubRow': { day: '{n} readers · {line}' }, // index.html:1109-1111
  'find.join': { day: 'Join' }, // index.html:1109
  'find.joined': { day: 'Joined' }, // index.html:1109 data-done

  // New_Club_Screen (#newclub)
  'newClub.title': { day: 'Start a club' }, // index.html:1125
  'newClub.name': { day: 'Name' }, // index.html:1126
  'newClub.namePlaceholder': { day: 'The Slow Burn' }, // index.html:1126 (the sample value, as a placeholder)
  'newClub.book': { day: 'Book' }, // index.html:1127
  'newClub.bookMeta': { day: '{author} · {pages} pages' }, // index.html:1128
  'newClub.change': { day: 'Change' }, // index.html:1128
  'newClub.pace': { day: 'Pace' }, // index.html:1129
  'newClub.chapterADay': { day: 'A chapter a day' }, // index.html:1131
  'newClub.fourAWeek': { day: 'Four chapters a week' }, // index.html:1132
  'newClub.doneDays': { day: 'Done in {n} days' }, // index.html:1131
  'newClub.doneWeeks': { day: 'Done in {n} weeks' }, // index.html:1132
  'newClub.where': { day: 'Where you meet' }, // index.html:1134
  'newClub.wherePlaceholder': { day: 'A café, library or bookshop (optional)' }, // index.html:1134
  'newClub.whereHint': { day: 'Members see it, and it is offered when two of them arrange a swap.' }, // index.html:1134
  'newClub.readers': { day: 'Readers' }, // index.html:1135
  'newClub.open': { day: 'Open to anyone' }, // index.html:1141
  'newClub.openOff': { day: 'Off, only readers you invite can join' }, // index.html:1141
  'newClub.openOn': { day: 'On, any reader can find it and join' }, // Requirement 53.4: the toggle turned on
  'newClub.startOne': { day: 'Start the club with {n} reader' }, // index.html:1136 data-say
  'newClub.startMany': { day: 'Start the club with {n} readers' }, // index.html:1142
  'newClub.pickFirst': { day: 'Pick a reader first' }, // Requirement 53.5

  // Read_Along_Screen (#readalong)
  'readAlong.title': { day: 'Read-along' }, // index.html:1153
  'readAlong.starts': { day: 'Starts {day} {month} · in {d} days' }, // index.html:1157
  'readAlong.startsTomorrow': { day: 'Starts {day} {month} · tomorrow' }, // Requirement 54.1, one day ahead
  'readAlong.startsToday': { day: 'Starts {day} {month} · today' }, // Requirement 54.1, the starting day
  'readAlong.running': { day: 'Started {day} {month} · day {n}' }, // a read-along under way (UI review)
  'readAlong.join': { day: 'Join the read-along' }, // index.html:1159
  'readAlong.joined': { day: 'You are in. First entry on {day} {month}' }, // Requirement 54.2
  'readAlong.entries': { day: 'First entries' }, // index.html:1162
  'readAlong.clubJoined': { day: '{n} of your club joined' }, // index.html:1162
  'readAlong.clubReaders': { day: '{n} readers in {club}' }, // the host club's readers (UI review)
  'readAlong.missed': { day: 'missed' }, // an entry past its date and not read yet (UI review)
  'readAlong.read': { day: '{title}, read' }, // a read entry for screen readers
  'readAlong.entryAt': { day: '{place} · {m} min' }, // index.html:1164
  'readAlong.entryMin': { day: '{m} min' }, // index.html:1167
  'readAlong.locked': { day: '{title}, opens on {day} {month}' }, // Requirement 54.3: a locked entry for screen readers
  'readAlong.open': { day: '{title}, open' }, // Requirement 54.3: an open entry for screen readers

  // Friend_Screen (#friend)
  'friend.title': { day: 'Reader' }, // index.html:1181
  'friend.more': { day: 'More about {name}' }, // index.html:1181 aria-label
  'friend.head': { day: 'CREAD LENDING LIBRARY' }, // index.html:1183
  'friend.readerNo': { day: 'Reader no. {no}' }, // index.html:1184
  'friend.since': { day: 'Member since {date}' }, // index.html:1184
  'friend.stampLeague': { day: '{rank} this week' },
  'friend.stampStreak': { day: '{d}-day streak' }, // index.html:1185
  'friend.stampWithYou': { day: '{d} days with you' }, // app.js:735
  'friend.race': { day: 'Start a race' }, // index.html:1187
  'friend.nudge': { day: 'Send a nudge' }, // index.html:1187
  'friend.nudgeSent': { day: 'Nudge sent' }, // app.js:760
  'friend.racesScore': { day: '{you} to {them}' }, // index.html:1188
  'friend.racesLabel': { day: 'Races, you to {name}' }, // index.html:1188
  'friend.inCommon': { day: 'Books in common' }, // index.html:1188
  'friend.now': { day: 'Reading now' }, // index.html:1190
  'friend.ahead': { day: 'Page {p} · {n} ahead of you' }, // index.html:1192
  'friend.behind': { day: 'Page {p} · {n} behind you' }, // app.js:736
  'friend.rereading': { day: 'Page {p} · rereading for a checkpoint' }, // app.js:738
  'friend.inClub': { day: 'Chapter {c} · {club} club' }, // index.html:1193
  'friend.quiet': { day: 'Chapter {c} · quiet for {d} days' }, // app.js:738
  'friend.paper': { day: 'Paper shelf' }, // index.html:1195
  'friend.openToSwap': { day: '{n} books open to swap' }, // index.html:1195
  'friend.onUpNext': { day: '{n} books open to swap · {k} on your Up next' }, // index.html:1195
  'friend.asksForYours': { day: '{n} books open to swap · asks for your {title}' }, // app.js:736
  'friend.youAsked': { day: '{n} books open to swap · you asked for one' }, // app.js:738
  'friend.seals': { day: 'Wax seals' }, // index.html:1198
  'friend.sealCount': { day: '{n} of 24' }, // index.html:1198
  // Friend_Sheet (#friendSheet)
  'friend.remove': { day: 'Remove from friends' }, // index.html:1204
  'friend.removeConfirm': { day: 'Tap again to stop being friends' }, // app.js:762
  'friend.removeDone': { day: 'No longer friends. {name} is not told' }, // app.js:762
  'friend.report': { day: 'Report {name}' }, // index.html:1205
  'friend.reportDone': { day: 'Reported. A person reads every report' }, // app.js:763
  'friend.block': { day: 'Block {name}' }, // index.html:1206
  'friend.blockConfirm': { day: 'Tap again to block {name}' }, // app.js:764
  'friend.blockDone': { day: 'Blocked. Undo it in Settings, under Account' }, // app.js:764
  'friend.close': { day: 'Close' }, // index.html:1207
});

