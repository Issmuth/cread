/** Strings shared across screens, with the same wording in both themes. */
import { defineCopy } from '../define';

export const shared = defineCopy({
  // Tab_Bar labels (app.js:135 `TABS`); the Today tab is in nightWordings.ts as `tabs.today`
  'tabs.library': { day: 'Library' },
  'tabs.races': { day: 'Compete' },
  'tabs.club': { day: 'Club' },
  // the reader's own tab, Your card (UI review, 30 Nov)
  'tabs.reader': { day: 'You' },

  // The `.icon-btn` back control's accessibility label (`aria-label="Back"` throughout index.html)
  'common.back': { day: 'Back' },
});
