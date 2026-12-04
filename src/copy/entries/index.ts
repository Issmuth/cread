/**
 * The Copy_Table: every entry file under `entries/`, merged into one table.
 *
 * To add a file: export its `defineCopy({...})` table and list it below. A key defined in two
 * files is a type error here (and throws when the table is built).
 */
import { mergeCopy } from '../define';

import { club } from './club';
import { emptyStates } from './emptyStates';
import { errors } from './errors';
import { exchange } from './exchange';
import { gallery } from './gallery';
import { guide } from './guide';
import { library } from './library';
import { navigation } from './navigation';
import { nightWordings } from './nightWordings';
import { profile } from './profile';
import { progress } from './progress';
import { races } from './races';
import { reading } from './reading';
import { seals } from './seals';
import { setup } from './setup';
import { shared } from './shared';
import { start } from './start';
import { today } from './today';

export const COPY = mergeCopy({
  nightWordings,
  shared,
  start,
  setup,
  errors,
  navigation,
  reading,
  library,
  today,
  races,
  progress,
  seals,
  club,
  exchange,
  profile,
  gallery,
  emptyStates,
  guide,
});
