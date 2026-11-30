/**
 * The Exchange group's own strings: the Exchange_Screen and Own_Book_Sheet (#exchange), the
 * Add_Paper_Screen (#addpaper), the Add_Own_Screen (#addown), the Their_Shelf_Screen (#theirshelf),
 * the Swap_Offer_Screen (#swapoffer), the Swap_Done_Screen (#swapdone) and the Swap_Chat_Screen with
 * its Chat_Sheet and Meet_Sheet (#swapchat). The wordings with a night version (`data-spooky`) are in
 * nightWordings.ts. Each comment names the Prototype source; numbers the screens compute are
 * placeholders. Entries marked "Requirement" have no Prototype wording of their own and follow the
 * requirement's.
 */
import { defineCopy } from '../define';

export const exchange = defineCopy({
  // Exchange_Screen (#exchange)
  'exchange.add': { day: 'Add a paper book' }, // index.html:1224 aria-label
  'exchange.shelf': { day: 'Your paper shelf' }, // index.html:1227
  'exchange.openCount': { day: '{o} open to swap' }, // index.html:1227
  'exchange.shelfLabel': { day: 'Your paper books' }, // Requirement 56.1: the Niche for screen readers
  'exchange.underWay': { day: 'Under way' }, // index.html:1234
  'exchange.done': { day: 'Done' }, // Requirement 56.5: the block head after both handovers
  'exchange.swapsOne': { day: '1 swap' }, // index.html:1234
  'exchange.swapsMany': { day: '{n} swaps' }, // Requirement 56.5, more than one swap
  'exchange.swapRow': { day: 'Swap no. {no} with {name}' }, // index.html:1236
  'exchange.noMeetUp': { day: 'No meet-up yet' }, // index.html:1236
  'exchange.meetUp': { day: '{weekday}, {time} · {place}' }, // app.js:511
  'exchange.bothHanded': { day: 'Both books changed hands' }, // Requirement 56.5
  'exchange.offers': { day: 'Offers' }, // index.html:1239
  'exchange.out': { day: '{n} of 3 requests out' }, // index.html:1239
  'exchange.asks': { day: '<b>{name}</b> asks for your {title}.' }, // index.html:1241
  'exchange.asksSub': { day: 'Pick one of theirs or decline · {d} days left' }, // index.html:1241
  'exchange.asksSubOne': { day: 'Pick one of theirs or decline · 1 day left' }, // Requirement 56.6, one day
  'exchange.answer': { day: 'Answer' }, // index.html:1241
  'exchange.askedOf': { day: 'Asked of {name} · {d} days left' }, // index.html:1242
  'exchange.askedOfOne': { day: 'Asked of {name} · 1 day left' }, // Requirement 56.6, one day
  'exchange.withdraw': { day: 'Withdraw' }, // index.html:1242
  'exchange.rule': { day: 'Three requests at a time. One frees up when it is answered, withdrawn or 7 days old.' }, // index.html:1245
  'exchange.browse': { day: 'Shelves to browse' }, // index.html:1248
  'exchange.findReaders': { day: 'Find readers' }, // index.html:1248
  'exchange.friend': { day: 'Friend' }, // index.html:1250
  'exchange.club': { day: 'In your club' }, // Requirement 56.9: a club member's relation
  'exchange.ownerRow': { day: '{relation} · {n} on paper' }, // index.html:1250
  'exchange.ownerUpNext': { day: '{relation} · {n} on paper · {k} on your Up next' }, // index.html:1250
  'exchange.ownerWants': { day: '{relation} · {n} on paper · wants your {title}' }, // index.html:1251
  'exchange.ownerAsked': { day: '{relation} · {n} on paper · you asked for one' }, // index.html:1252
  'exchange.privacy': { day: 'Only your friends and the members of your clubs see your paper shelf, and you theirs.' }, // index.html:1255
  // Own_Book_Sheet (#ownSheet)
  'own.label': { day: 'Your paper book' }, // index.html:1258 aria-label
  'own.meta': { day: '{edition} · on your shelf since {month}' }, // index.html:1260
  'own.ownCopy': { day: 'Your own copy' }, // app.js:793
  'own.condition': { day: 'Condition' }, // index.html:1261
  'own.good': { day: 'Good' }, // index.html:1262
  'own.worn': { day: 'Worn' }, // index.html:1262
  'own.wellLoved': { day: 'Well loved' }, // index.html:1262
  'own.open': { day: 'Open to swap' }, // index.html:1263
  'own.openDetail': { day: 'Readers can ask for it' }, // index.html:1263
  'own.remove': { day: 'Remove from my shelf' }, // index.html:1264
  'own.removeConfirm': { day: 'Tap again to take {title} off' }, // app.js:802
  'own.done': { day: 'Done' }, // index.html:1265

  // Add_Paper_Screen (#addpaper)
  'addPaper.title': { day: 'Add a paper book' }, // index.html:1276
  'addPaper.search': { day: 'Title, author or ISBN' }, // index.html:1277 aria-label
  'addPaper.scan': { day: 'Scan the barcode' }, // index.html:1277 aria-label
  'addPaper.meta': { day: '{author} · {year}' }, // index.html:1278
  'addPaper.found': { day: '{title} by {author}, the catalogue match' }, // Requirement 57.2: the match for screen readers
  'addPaper.none': { day: 'No book in the catalogue matches.' }, // Requirement 57.2: no match
  'addPaper.byHand': { day: 'Not in the catalogue? Add it by hand' }, // index.html:1279
  'addPaper.cameraOff': { day: 'Camera access is off. Type the title or ISBN instead.' }, // Requirement 57.4
  'addPaper.edition': { day: 'Edition, if you know it' }, // index.html:1282
  'addPaper.openDetail': { day: 'Readers can ask for it. Off, it only shows on your shelf.' }, // index.html:1283
  'addPaper.exLibris': { day: 'Ex libris' }, // index.html:1284
  'addPaper.readerNo': { day: 'Cread reader no. {no}' }, // index.html:1284
  'addPaper.put': { day: 'Put it on my shelf' }, // index.html:1286

  // Add_Own_Screen (#addown)
  'addOwn.title': { day: 'A book of your own' }, // index.html:1296
  'addOwn.lead': { day: 'Not in the Cread catalogue. It swaps like any other.' }, // index.html:1297
  'addOwn.cover': { day: 'Add the cover' }, // index.html:1299
  'addOwn.coverLabel': { day: 'Attach a picture of the cover' }, // index.html:1299 aria-label
  'addOwn.take': { day: 'Take a picture' }, // index.html:1302
  'addOwn.attach': { day: 'Attach a picture' }, // index.html:1303
  'addOwn.titleField': { day: 'Title' }, // index.html:1306
  'addOwn.titlePlaceholder': { day: 'The Secret History' }, // index.html:1306 (the sample value, as a placeholder)
  'addOwn.author': { day: 'Author' }, // index.html:1307
  'addOwn.authorPlaceholder': { day: 'Donna Tartt' }, // index.html:1307 (the sample value, as a placeholder)
  'addOwn.spineTitle': { day: 'Title' }, // Requirement 57.7: the Spine with no title yet
  'addOwn.cameraOff': { day: 'Camera access is off. Attach a picture instead.' }, // Requirement 80.3
  'addOwn.photosOff': { day: 'Photo access is off. Take a picture instead.' }, // Requirement 80.3

  // Their_Shelf_Screen (#theirshelf)
  'theirShelf.title': { day: "{name}'s shelf" }, // index.html:1321
  'theirShelf.who': { day: '{n} on paper · {swaps} swaps done · {relation}' }, // index.html:1322
  'theirShelf.whoOne': { day: '{n} on paper · 1 swap done · {relation}' }, // Requirement 58.1, one swap
  'theirShelf.friend': { day: 'your friend' }, // Requirement 58.1: a friend's relation
  'theirShelf.club': { day: 'in your club' }, // index.html:1322
  'theirShelf.stampFriend': { day: 'Friend' }, // index.html:1322
  'theirShelf.stampClub': { day: 'Club' }, // Requirement 58.1
  'theirShelf.books': { day: "{name}'s paper books" }, // index.html:1324 aria-label
  'theirShelf.plate': { day: '{name} · {n} on paper' }, // index.html:1326
  'theirShelf.upNext': { day: 'On your Up next' }, // index.html:1330
  'theirShelf.condition': { day: '{condition} · {edition}' }, // index.html:1330
  'theirShelf.ask': { day: 'Ask for this book' }, // index.html:1332
  'theirShelf.asked': { day: 'Asked. {name} has {d} days to choose' }, // app.js:452
  'theirShelf.instead': { day: 'Ask for this one instead' }, // app.js:452
  'theirShelf.noneLeft': { day: 'No requests left. Withdraw one first' }, // app.js:452
  'theirShelf.outNone': { day: '{n} of 3 requests out. None left' }, // app.js:450
  'theirShelf.inReturn': { day: 'In return' }, // index.html:1336
  'theirShelf.picks': { day: '{name} picks one of {k}' }, // app.js:728
  'theirShelf.returnNote': {
    day: '{name} sees your open books and picks one, or declines. If they agree, a swap slip opens with a chat for fixing the meet-up.',
  }, // index.html:1338

  // Swap_Offer_Screen (#swapoffer)
  'swapOffer.asksFor': { day: '{name} asks for' }, // index.html:1354
  'swapOffer.yours': { day: 'Your {title}' }, // index.html:1354
  'swapOffer.onPaper': { day: '{n} on paper' }, // index.html:1359
  'swapOffer.decline': { day: 'Decline' }, // index.html:1368
  'swapOffer.declined': { day: 'Declined. {name} is told kindly' }, // index.html:1368 data-done
  'swapOffer.fine': { day: 'A chat with {name} opens once you both agree. The offer lapses in {d} days.' }, // index.html:1370
  'swapOffer.fineOne': { day: 'A chat with {name} opens once you both agree. The offer lapses in 1 day.' }, // Requirement 59.1, one day
  'swapOffer.gone': { day: 'This offer is no longer open.' }, // Requirement 59.3: an answered or lapsed request

  // Swap_Done_Screen (#swapdone)
  'swapDone.slip': { day: 'EXCHANGE SLIP · NO. {no}' }, // index.html:1383
  'swapDone.from': { day: 'from {owner}' }, // index.html:1385
  'swapDone.oneForOne': { day: 'One book for one book' }, // index.html:1391
  'swapDone.meetUp': { day: 'Meet up' }, // index.html:1396
  'swapDone.by': { day: 'By {day} {month}' }, // index.html:1396
  'swapDone.unknownDay': { day: '?' }, // index.html:1397
  'swapDone.noMeetUp': { day: 'No time or place yet' }, // index.html:1398
  'swapDone.propose': { day: 'Tap to propose a time and place' }, // index.html:1398
  'swapDone.meetSet': { day: '{weekday}, {time} · {place}' }, // app.js:511
  'swapDone.reminder': { day: 'Agreed in the chat. A reminder comes that morning' }, // app.js:511
  'swapDone.meetPast': { day: 'Agreed in the chat. The day has passed' }, // a past Meet_Up (device check)
  'swapDone.message': { day: 'Message {name}' }, // index.html:1399
  'swapDone.theirs': { day: '<b>{name}</b> brings theirs.' }, // index.html:1402
  'swapDone.theirsSub': { day: 'Tap when it is in your hands' }, // index.html:1402
  'swapDone.haveIt': { day: 'I have it' }, // index.html:1402
  'swapDone.inHands': { day: 'In your hands' }, // app.js:590
  'swapDone.yours': { day: '<b>Your {title}</b>' }, // index.html:1403
  'swapDone.yoursSub': { day: 'Tap when it has changed hands' }, // index.html:1403
  'swapDone.gaveIt': { day: 'I gave it' }, // index.html:1403
  'swapDone.handedOver': { day: 'Handed over' }, // app.js:590
  // UI review: each reader confirms only the book they received; a missed meet-up
  'swapDone.yoursSubTheirs': { day: '{name} confirms when it is in their hands' },
  'swapDone.waitingThem': { day: 'Waiting for {name}' },
  'swapDone.theyHaveIt': { day: 'With {name}' },
  'swapDone.didYouMeet': { day: 'Did you meet at {place}?' },
  'swapDone.weMet': { day: 'We met' },
  'swapDone.weDidNot': { day: "We didn't" },
  'swapDone.newTime': { day: 'Propose a new time' },
  'swapDone.seal': { day: 'Wax seal: First exchange' }, // index.html:1405
  'swapDone.sealNew': { day: 'New wax seal: First exchange' }, // app.js:596
  'swapDone.sealWait': { day: 'Yours when both books have changed hands. Both shelves update then.' }, // index.html:1405
  'swapDone.sealDone': { day: '{received} is on your paper shelf, and {given} on theirs.' }, // app.js:596
  'swapDone.ended': { day: 'This swap was called off. Both books stay where they are.' }, // Requirement 60.17
  'swapDone.lapsed': { day: 'This swap lapsed. Both books stay where they are.' }, // Requirement 59.12

  // Swap_Chat_Screen (#swapchat)
  'swapChat.options': { day: 'Swap options, report or block' }, // index.html:1416 aria-label
  'swapChat.pin': { day: 'Swap no. {no}' }, // index.html:1417
  'swapChat.pinPair': { day: '{given} for {received}' }, // index.html:1417
  'swapChat.today': { day: 'Today' }, // index.html:1419
  'swapChat.dayLabel': { day: '{weekday} {day} {month}' }, // Requirement 60.2: the day separator before today
  'swapChat.proposed': { day: '{who} proposed a meet-up' }, // index.html:1423
  'swapChat.you': { day: 'You' }, // app.js:529
  'swapChat.when': { day: '{weekday}, {time}' }, // index.html:1423
  'swapChat.agree': { day: 'Agree' }, // index.html:1423
  'swapChat.another': { day: 'Another time' }, // index.html:1423
  'swapChat.waiting': { day: 'Waiting for {name}' }, // app.js:529
  'swapChat.agreed': { day: 'Agreed' }, // app.js:530
  'swapChat.meetUpSet': {
    day: 'Meet-up set: {weekday} {day} {month}, {time}, {place}. You both get a reminder that morning.',
  }, // app.js:510
  'swapChat.handedOver': { day: 'Both books have changed hands. This chat closes in a week.' }, // app.js:604
  'swapChat.closed': { day: 'This chat is closed.' }, // Requirement 60.18
  'swapChat.typing': { day: '{name} is typing' }, // Requirement 60.5: the typing indicator for screen readers
  'swapChat.proposeLabel': { day: 'Propose a meet-up' }, // index.html:1452 aria-label
  'swapChat.messageLabel': { day: 'Message to {name}' }, // index.html:1452 aria-label
  'swapChat.placeholder': { day: 'Write a message' }, // index.html:1452
  'swapChat.send': { day: 'Send' }, // index.html:1452 aria-label
  // Chat_Sheet (#chatSheet)
  'chatSheet.label': { day: 'Swap options' }, // index.html:1426 aria-label
  'chatSheet.callOff': { day: 'Call off this swap' }, // index.html:1427
  'chatSheet.callOffConfirm': { day: 'Tap again to call off swap no. {no}' }, // index.html:1427 data-confirm
  'chatSheet.callOffDone': { day: 'Swap called off. Both books stay where they are' }, // index.html:1427 data-done
  'chatSheet.report': { day: 'Report {name}' }, // index.html:1428
  'chatSheet.reportDone': { day: 'Reported. A person reads every report' }, // index.html:1428 data-done
  'chatSheet.block': { day: 'Block {name}' }, // index.html:1429
  'chatSheet.blockConfirm': { day: 'Tap again to block {name}' }, // index.html:1429 data-confirm
  'chatSheet.blockDone': { day: 'Blocked. The swap is called off' }, // index.html:1429 data-done
  'chatSheet.close': { day: 'Close' }, // index.html:1430
  // Meet_Sheet (#meetSheet)
  'meet.title': { day: 'Propose a meet-up' }, // index.html:1433
  'meet.lead': { day: '{name} gets it as a card in the chat to agree to or turn down.' }, // index.html:1434
  'meet.day': { day: 'Day' }, // index.html:1435
  'meet.dayNote': { day: 'until {day} {month}, when an unmet swap lapses' }, // index.html:1435
  'meet.dayChip': { day: '{weekday} {day}' }, // index.html:1436
  'meet.time': { day: 'Time' }, // index.html:1437
  'meet.other': { day: 'Other' }, // index.html:1438
  'meet.otherLabel': { day: 'Another time' }, // index.html:1439 aria-label
  'meet.place': { day: 'Place' }, // index.html:1440
  'meet.placeClub': { day: '{street} · where {club} meets, a club you share' }, // app.js:882
  'meet.placeClubOnly': { day: 'Where {club} meets, a club you share' }, // app.js:882, a place with no street
  'meet.placeSaved': { day: '{street} · one of your places' }, // app.js:883
  'meet.placeFound': { day: '{street} · found by search' }, // app.js:907
  'meet.more': { day: 'Another public place' }, // index.html:1442
  'meet.search': { day: 'Café, library or bookshop' }, // index.html:1444 placeholder
  'meet.searchLabel': { day: 'Search for a public place' }, // index.html:1444 aria-label
  'meet.noPlace': { day: 'No public place by that name nearby.' }, // app.js:873
  'meet.save': { day: 'Save to my places' }, // index.html:1446
  'meet.saveDetail': { day: 'Offered again next time' }, // index.html:1446
  'meet.fine': {
    day: 'Places come from the clubs you share with {name} and from your saved places (Settings, Meet-up places). Search only finds public places; nobody is asked for a home address.',
  }, // index.html:1448
  'meet.send': { day: 'Send the proposal' }, // index.html:1449
  'meet.cancel': { day: 'Cancel' }, // index.html:1450
});
