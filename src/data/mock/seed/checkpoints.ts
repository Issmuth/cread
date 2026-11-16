/**
 * Seed_Data: friend-set Checkpoints and the Write_Screen's passages.
 *
 * Sources:
 * - Irisftw's Checkpoint at page 120 of Crime and Punishment (41.7): design/index.html lines
 *   731-750 (#checkpoint: question and answers A to C, B right) and design/app.js lines 216 and
 *   221 (the explanation, and "Page 117 has it").
 * - Passages and their verification (44.5): design/app.js line 555 (`const PASSAGES`).
 * - The opening question of the Write_Screen: design/index.html lines 765-768 (#write).
 */
import type { Checkpoint } from '@/domain';
import type { CheckpointsRecord } from '../graph';
import { CHECKPOINT_IRIS_CRIME_120, RACE_CRIME } from './ids';
import { R } from './readers';

export const IRIS_CHECKPOINT: Checkpoint = {
  id: CHECKPOINT_IRIS_CRIME_120,
  bookId: 'crime',
  page: 120,
  setBy: R.iris,
  question: 'The things are hidden under the stone. Whose room does Raskolnikov climb to next?',
  answers: ["Sonia's", "Razumikhin's", 'The police office'],
  rightIndex: 1,
  explanation: "Razumikhin's. His old friend from the university, who offers him work he is too ill to take.",
  answerPage: 117,
};

export function seedCheckpoints(): CheckpointsRecord {
  return {
    all: [{ ...IRIS_CHECKPOINT, answers: [...IRIS_CHECKPOINT.answers] }],
    answered: [],
    passages: {
      // design/app.js line 555: [pages, last page, page holding the answer or 0].
      [RACE_CRIME]: [
        { from: 104, to: 108, foundOn: 107 },
        { from: 100, to: 103, foundOn: null },
        { from: 109, to: 112, foundOn: null },
      ],
    },
    drafts: {
      [RACE_CRIME]: {
        raceId: RACE_CRIME,
        bookId: 'crime',
        question: 'Where does he hide what he took?',
        rightAnswer: 'Under a stone in a yard',
        wrongAnswers: ['Behind the wallpaper', 'In the canal'],
      },
    },
  };
}
