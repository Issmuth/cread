/**
 * The Profile, Friends, Seals, Settings, Places and Account screens' strings (screens 47 to 52,
 * Requirements 61 to 65), with the Prototype source of each. Night wordings ("Burn the card?") live in
 * `nightWordings.ts`; the seal names and rules in `seals.ts`.
 */
import { defineCopy } from '../define';

export const profile = defineCopy({
  // Profile_Screen (47)
  'profile.title': { day: 'Your card' }, // index.html:1468
  'profile.settings': { day: 'Settings' }, // index.html:1468 aria-label
  'profile.head': { day: 'CREAD LENDING LIBRARY' }, // index.html:1470
  'profile.photo': { day: 'Change your photo' }, // index.html:1471 aria-label
  'profile.photoFailed': { day: 'That photo could not be used. Try another.' }, // Requirement 22.12
  'profile.booksFinished': { day: 'Books finished' }, // index.html:1475
  'profile.pagesRead': { day: 'Pages read' }, // index.html:1475
  'profile.checkpointsPassed': { day: 'Checkpoints passed' }, // index.html:1476
  'profile.pct': { day: '{n}%' }, // index.html:1476 ("91%")
  'profile.friends': { day: 'Friends' }, // index.html:1476
  'profile.seals': { day: 'Wax seals' }, // index.html:1479
  'profile.allSeals': { day: 'See all 24' }, // index.html:1479
  'profile.finished': { day: 'Finished' }, // index.html:1486
  'profile.wholeShelf': { day: 'See the whole shelf' }, // index.html:1486
  'profile.finishedPlate': { day: '{n} books' }, // index.html:1490
  'profile.finishedPlateOne': { day: '1 book' }, // Requirement 61.3, one book
  'profile.words': { day: 'Words to review' }, // index.html:1493
  // a row to the Friends_Screen: the stat alone did not read as a way in (device review, 30 Nov)
  'profile.yourFriends': { day: 'Your friends' },
  'profile.friendsOne': { day: '1 friend' },
  'profile.friendsMany': { day: '{n} friends' },
  'profile.find': { day: 'Find readers' }, // index.html:1494
  'profile.suggestions': { day: '{n} suggestions' }, // index.html:1494
  'profile.suggestionsOne': { day: '1 suggestion' }, // Requirement 61.3, one suggestion

  // Friends_Screen (48)
  'friends.title': { day: 'Friends' }, // index.html:1505
  'friends.find': { day: 'Find readers' }, // index.html:1505 aria-label
  'friends.requests': { day: 'Requests' }, // index.html:1507
  'friends.friendOf': { day: 'Friend of {name} · {xp} XP' }, // index.html:1508
  'friends.xp': { day: '{xp} XP' }, // Requirement 61.4, no friend in common
  'friends.decline': { day: 'Decline' }, // index.html:1508
  'friends.declined': { day: 'Declined' }, // index.html:1508 data-done
  'friends.accept': { day: 'Accept' }, // index.html:1508
  'friends.accepted': { day: 'Friends' }, // index.html:1508 data-done
  'friends.list': { day: 'Friends' }, // index.html:1511
  'friends.streak': { day: '{d}-day streak' }, // index.html:1513
  'friends.withYou': { day: '{d} days running with you' }, // index.html:1514
  'friends.quiet': { day: 'Quiet for {d} days' }, // index.html:1515
  'friends.reading': { day: '{status} · reading {title}' }, // index.html:1513-1515
  'friends.readingMore': { day: '{status} · reading {title} and {n} more' }, // a friend with several books open (UI review)
  'friends.findAll': { day: 'Find readers and clubs' }, // index.html:1518

  // Seals_Screen (49)
  'sealsScreen.title': { day: 'Wax seals' }, // index.html:1528
  'sealsScreen.progress': { day: '{a}/{z}' }, // index.html:1529
  'sealsScreen.pressed': { day: 'Pressed' }, // app.js:612
  'sealsScreen.count': { day: '{p} of {z}' }, // index.html:1531
  'sealsScreen.family.streak': { day: 'Streak' }, // index.html:1531
  'sealsScreen.family.books': { day: 'Books' }, // index.html:1535
  'sealsScreen.family.races': { day: 'Races' }, // index.html:1539
  'sealsScreen.family.club': { day: 'Club and friends' }, // index.html:1543
  'sealsScreen.family.words': { day: 'Words and checkpoints' }, // index.html:1547
  'sealsScreen.family.exchange': { day: 'Exchange' }, // index.html:1551

  // Settings_Screen (50)
  'settings.title': { day: 'Settings' }, // index.html:1563
  'settings.appearance': { day: 'Appearance' }, // index.html:1565
  'settings.spooky': { day: 'Spooky mode' }, // index.html:1567
  'settings.spookyDetail': { day: 'Cobwebs, dust, a darker room and horror picks' }, // index.html:1567
  'settings.reading': { day: 'Reading' }, // index.html:1571
  'settings.goal': { day: 'Daily goal' }, // index.html:1573
  'settings.reminder': { day: 'Reminder' }, // index.html:1574
  'settings.reminderOff': { day: 'Off' }, // Requirement 63.1, no reminder set
  'settings.aids': { day: 'Reading aids' }, // index.html:1575
  'settings.privacy': { day: 'Privacy' }, // index.html:1579
  'settings.showPage': { day: 'Show my page to friends' }, // index.html:1581
  'settings.friendsCheckpoints': { day: 'Friends can set checkpoints for me' }, // index.html:1582
  'settings.league': { day: 'Appear on the weekly leaderboard' }, // index.html:1583
  'settings.paperShelf': { day: 'Show my paper shelf' }, // index.html:1584
  'settings.showPageDetail': { day: 'Off: friends see you in races and clubs without your page' },
  'settings.friendsCheckpointsDetail': { day: "Off: questions friends set skip you; the book's own still apply" },
  'settings.leagueDetail': { day: "Off: you are hidden from other readers' leaderboard" },
  'settings.paperShelfDetail': { day: 'To friends and club members, never to anyone else' }, // index.html:1584
  'settings.exchange': { day: 'Exchange' }, // index.html:1588
  'settings.places': { day: 'Meet-up places' }, // index.html:1590
  'settings.placesSaved': { day: '{n} saved' }, // app.js:892
  'settings.placesNone': { day: 'None saved' }, // app.js:892
  'settings.accessibility': { day: 'Accessibility' }, // index.html:1594
  'settings.reduceMotion': { day: 'Reduce motion' }, // index.html:1596
  'settings.reduceMotionDetail': { day: 'Stops the candle flicker, the spider and the dust' }, // index.html:1596
  'settings.readAloud': { day: 'Read quiz questions aloud' }, // index.html:1597
  'settings.largerButtons': { day: 'Larger buttons' }, // index.html:1598
  'settings.notifications': { day: 'Notifications' }, // index.html:1602
  'settings.nudges': { day: 'Nudges from friends' }, // index.html:1604
  'settings.checkpoints': { day: 'Checkpoints set for me' }, // index.html:1605
  'settings.kudos': { day: 'Kudos' }, // index.html:1606
  'settings.swaps': { day: 'Swaps and meet-ups' }, // index.html:1607
  'settings.swapsDetail': { day: 'Offers, answers, and the morning of a meet-up' }, // index.html:1607
  'settings.account': { day: 'Account' }, // index.html:1611
  'settings.card': { day: 'Reader card' }, // index.html:1613
  'settings.cardValue': { day: 'Name and photo' }, // index.html:1613
  'settings.email': { day: 'Email, password and data' }, // index.html:1614
  'settings.logOut': { day: 'Log out' }, // index.html:1615
  // About and credits (launch task 3.5): the licences of what Cread ships
  'settings.about': { day: 'About' },
  'settings.version': { day: 'Version' },
  'settings.credits': {
    day: 'Books from Project Gutenberg, in the public domain. Definitions from Wiktionary, under CC BY-SA 4.0. Fonts under the SIL Open Font License; icons from Phosphor, under the MIT License.',
  },

  // Places_Screen (51)
  'places.title': { day: 'Meet-up places' }, // index.html:1626
  'places.lead': { day: 'Offered when you propose a meet-up for a swap, after the meeting places of the clubs you share.' }, // index.html:1628
  'places.mine': { day: 'Your places' }, // index.html:1630
  'places.saved': { day: '{street} · saved {when}' }, // app.js:888
  'places.savedToday': { day: '{street} · saved today' }, // app.js:895
  'places.remove': { day: 'Remove' }, // app.js:888
  'places.removeLabel': { day: 'Remove {name}' }, // Requirement 64.4, the button's name
  'places.none': { day: 'No places saved yet. Add one below, or save one when you propose a meet-up.' }, // app.js:889
  'places.clubs': { day: 'From your clubs' }, // index.html:1634
  'places.club': { day: '{street} · {club} meets here, {when}' }, // app.js:891
  'places.clubNoStreet': { day: '{club} meets here, {when}' }, // app.js:891, no street
  'places.clubNoWhen': { day: '{street} · {club} meets here' }, // app.js:891, no meeting time
  'places.clubOnly': { day: '{club} meets here' }, // app.js:891, neither
  'places.clubWhen': { day: '{day}s {time}' }, // app.js:865 ("Sundays 16:00")
  'places.clubStamp': { day: 'Club' }, // app.js:891
  'places.add': { day: 'Add a place' }, // index.html:1638
  'places.search': { day: 'Café, library or bookshop' }, // index.html:1639 placeholder
  'places.searchLabel': { day: 'Search for a public place' }, // index.html:1639 aria-label
  'places.noResult': { day: 'No public place by that name' }, // Requirement 60.12
  'places.fine': {
    day: 'Search only finds public places: cafés, libraries, bookshops and museums. Cread never asks for a home address.',
  }, // index.html:1642

  // Account_Screen (52)
  'account.title': { day: 'Account' }, // index.html:1652
  'account.email': { day: 'Email' }, // index.html:1653
  'account.confirmed': { day: 'Confirmed' }, // index.html:1653
  'account.unconfirmed': { day: 'Check your inbox to confirm' }, // a changed email before its link is used (UI review)
  'account.currentPassword': { day: 'Current password' }, // needed to save any change (UI review)
  'account.currentWrong': { day: 'That is not your current password.' },
  'account.password': { day: 'New password' }, // index.html:1654
  'account.passwordPlaceholder': { day: 'Leave empty to keep yours' }, // index.html:1654
  'account.passwordShort': { day: 'The minimum is 8.' }, // Requirement 65.3
  'account.save': { day: 'Save changes' }, // index.html:1655
  // the shared demo account is locked on Staging so no reviewer locks the others out (backend I83)
  'account.demoLocked': { day: 'This is the shared demo account, so its email and password stay as they are.' },
  'account.saved': { day: 'Saved' }, // index.html:1655 data-done
  'account.data': { day: 'Your data' }, // index.html:1657
  'account.export': { day: 'Export my notes and words' }, // index.html:1659
  'account.exported': { day: 'A copy is on its way to your email' }, // index.html:1659 data-done
  'account.blocked': { day: 'Blocked readers' }, // index.html:1660
  'account.blockedNone': { day: 'None' }, // index.html:1660
  'account.unblock': { day: 'Unblock' }, // app.js:771
  'account.unblockLabel': { day: 'Unblock {name}' }, // Requirement 65.6, the button's name
  'account.delete': { day: 'Delete my account' }, // index.html:1664
  'deleteSheet.text': {
    day: 'Your shelf, the {s}-day streak, {seals} wax seals and your notes go for good. Agreed swaps are called off. Races and clubs go on without you.',
  }, // index.html:1669
  'deleteSheet.delete': { day: 'Delete everything' }, // index.html:1670
  'deleteSheet.keep': { day: 'Keep my account' }, // index.html:1671
});
