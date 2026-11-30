/**
 * The empty states of a new reader's screens (backend decision I77 follow-up; the `EmptyNote` look):
 * what a list says before it has anything in it, by day and after dark. Each names what will arrive and,
 * where the screen has no button for it already, how to make it arrive.
 */
import { defineCopy } from '../define';

export const emptyStates = defineCopy({
  'empty.inbox': {
    day: 'No letters yet. Nudges, race invites and swap offers arrive here.',
    spooky: 'No letters yet. Whatever comes looking for you slips in here.',
  },
  'empty.races': {
    day: 'No races yet. Race a friend through a book you both read.',
    spooky: 'No races yet. Chase a friend through a book in the dark.',
  },
  'empty.feed': {
    day: 'When friends read, finish parts or keep streaks, it shows here.',
    spooky: 'When your fellow readers stir in the night, you will hear it here.',
  },
  'empty.friends': {
    day: 'No friends yet. Their library cards are filed here once you add them.',
    spooky: 'No friends yet. No one has signed the register.',
  },
  'empty.browse': {
    day: 'Paper shelves of your friends and club members show here.',
    spooky: 'No shelves to rummage through yet. Your friends keep theirs here.',
  },
  'empty.words': {
    day: 'No words saved yet. Tap any word while reading to look it up and keep it.',
    spooky: 'No words saved yet. Tap any word in the dark to keep it.',
  },
  'empty.hunt': {
    day: "This week's hunt is still being gathered. Come back soon.",
    spooky: "This week's hunt is still hidden. Come back soon.",
  },
  // the titles over the notes
  'empty.inboxTitle': { day: 'All caught up', spooky: 'Quiet as a crypt' },
  'empty.racesTitle': { day: 'No races yet', spooky: 'No chase yet' },
  'empty.feedTitle': { day: 'Nothing new from friends', spooky: 'Not a sound' },
  'empty.friendsTitle': { day: 'No friends yet', spooky: 'The register is empty' },
  'empty.browseTitle': { day: 'No shelves to browse', spooky: 'Nothing to rummage' },
  'empty.wordsTitle': { day: 'No words yet', spooky: 'No words yet' },
  'empty.huntTitle': { day: 'Hunt on its way', spooky: 'Hunt still hidden' },
  'empty.openLibrary': { day: 'Open the library' },
});
