/**
 * The Copy_Table: every entry file under `entries/`, merged into one table.
 *
 * To add a file: export its `defineCopy({...})` table and list it below. A key defined in two
 * files is a type error here (and throws when the table is built).
 */
import { mergeCopy } from '../define';

import { errors } from './errors';
import { library } from './library';
import { navigation } from './navigation';
import { nightWordings } from './nightWordings';
import { reading } from './reading';
import { shared } from './shared';
import { start } from './start';

export const COPY = mergeCopy({
  nightWordings,
  shared,
  start,
  errors,
  navigation,
  reading,
  library,
});
