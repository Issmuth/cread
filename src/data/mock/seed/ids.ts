/** Ids of the Seed_Data records that several seed tables point at. */
export const RACE_CRIME = 'race-crime';
export const RACE_TIME_MACHINE = 'race-timemachine';
export const RACE_PRIDE_INVITE = 'race-pride';

export const CLUB_NIGHT_SHIFT = 'nightshift';
export const CLUB_SLOW_RUSSIANS = 'russians';
export const CLUB_SHORT_STORY_SUNDAYS = 'sundays';
export const CLUB_WHITBY_WATCH = 'whitby';

export const READ_ALONG_DRACULA = 'readalong-dracula';
export const READ_ALONG_MUMMY = 'readalong-mummy';

export const FRIEND_REQUEST_CLERVAL = 'fr-clerval';

export const CHECKPOINT_IRIS_CRIME_120 = 'cp-crime-120-iris';

/** The User's paper books. */
export const PAPER_MY_DRACULA = 'paper-corvid-dracula';

export const REQUEST_PIXEL_DRACULA = 'req-pixel-dracula';
export const REQUEST_ISHMAEL_KIDNAPPED = 'req-corvid-kidnapped';
export const REQUEST_MARLOW_BEETLE = 'req-corvid-beetle';

/** A Paper_Shelf book's id: its owner and its catalogue key. */
export const paperId = (owner: string, key: string): string => `paper-${owner}-${key}`;
