/**
 * The development-only Screen_Gallery's strings (Requirement 84). The group names are the Prototype's
 * group headings; the rest name the switches of Requirement 84.3.
 */
import { defineCopy } from '../define';

export const gallery = defineCopy({
  'gallery.title': { day: 'Screen gallery' }, // Requirement 84.1
  'gallery.lead': { day: 'Open any screen in either theme to compare it with the Prototype.' }, // Requirement 84, user story
  'gallery.theme': { day: 'Theme' }, // Requirement 84.2
  'gallery.day': { day: 'Day' }, // Requirement 84.2, the Day_Theme
  'gallery.spooky': { day: 'Spooky' }, // Requirement 84.2, the Spooky_Theme
  'gallery.backend': { day: 'Mock backend' }, // Requirement 84.3
  'gallery.clock': { day: 'Clock' }, // Requirement 84.3, the Mock_Clock mode
  'gallery.pinned': { day: 'Pinned' }, // Requirement 76.4
  'gallery.live': { day: 'Live' }, // Requirement 76.4
  'gallery.yearOn': { day: 'Year-on seed' }, // Requirement 84.3, 77.5
  'gallery.yearOnDetail': { day: 'The Finished shelf holds a year of books. Switching it resets the data.' }, // Requirement 77.5
  'gallery.failures': { day: 'Failing calls' }, // Requirement 84.3, the failure share
  'gallery.pct': { day: '{n}%' }, // Requirement 84.3
  'gallery.reset': { day: 'Reset to Seed_Data' }, // Requirement 84.3
  'gallery.now': { day: 'The Mock_Clock reads {date}, {time}.' }, // where Next day has taken the pinned clock (device check)
  'gallery.nextDay': { day: 'Next day' }, // the pinned clock moves on a day and friends live it (UI review)
  'gallery.resetDone': { day: 'Back to Seed_Data' }, // Requirement 84.3
  'gallery.row': { day: '{nn} · {name}' }, // Requirement 84.1, number and name
  'gallery.open': { day: 'Open {name} in the {theme} theme' }, // Requirement 84.2
  'gallery.group.start': { day: 'Getting started' }, // index.html:27
  'gallery.group.today': { day: 'Today' }, // index.html:236
  'gallery.group.library': { day: 'Library' }, // index.html:429
  'gallery.group.reading': { day: 'Reading' }, // index.html:557
  'gallery.group.races': { day: 'Races' }, // index.html:841
  'gallery.group.club': { day: 'Club' }, // index.html:992
  'gallery.group.exchange': { day: 'Exchange' }, // index.html:1216
  'gallery.group.you': { day: 'You' }, // index.html:1460
});
