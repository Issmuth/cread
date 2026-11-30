/** Races and checkpoints. */
import type {
  AnswerIndex,
  BookCheckpoint,
  BookId,
  Checkpoint,
  CheckpointDraft,
  CheckpointId,
  DraftQuestion,
  NewRace,
  Passage,
  Race,
  RaceId,
  RaceResult,
} from '@/domain';

import { keys } from '../keys';
import { useRepoMutation, useRepoQuery, type RepoQueryOptions as Opts } from '../repoHooks';

// races

export function useRaces(options?: Opts<Race[]>) {
  return useRepoQuery(keys.race.list(), (r) => r.race.list(), options);
}

export function useRace(id: RaceId, options?: Opts<Race>) {
  return useRepoQuery(keys.race.detail(id), (r) => r.race.get(id), options);
}

export function useRaceResult(id: RaceId, options?: Opts<RaceResult>) {
  return useRepoQuery(keys.race.result(id), (r) => r.race.result(id), options);
}

export function useCreateRaceMutation() {
  return useRepoMutation('race.create', (r, race: NewRace) => r.race.create(race));
}

export function useJoinRaceMutation() {
  return useRepoMutation('race.join', (r, id: RaceId) => r.race.join(id));
}

export function useDeclineRaceMutation() {
  return useRepoMutation('race.decline', (r, id: RaceId) => r.race.decline(id));
}

// checkpoints

export function useCheckpoint(id: CheckpointId, options?: Opts<Checkpoint>) {
  return useRepoQuery(keys.checkpoint.detail(id), (r) => r.checkpoint.get(id), options);
}

export function useBookCheckpoints(bookId: BookId, options?: Opts<BookCheckpoint[]>) {
  return useRepoQuery(keys.checkpoint.forBook(bookId), (r) => r.checkpoint.forBook(bookId), options);
}

export function usePassages(raceId: RaceId, options?: Opts<Passage[]>) {
  return useRepoQuery(keys.checkpoint.passages(raceId), (r) => r.checkpoint.passages(raceId), options);
}

export function useDraftQuestion(raceId: RaceId, options?: Opts<DraftQuestion | null>) {
  return useRepoQuery(keys.checkpoint.draft(raceId), (r) => r.checkpoint.draft(raceId), options);
}

export function useAnswerCheckpointMutation() {
  return useRepoMutation('checkpoint.answer', (r, v: { readonly id: CheckpointId; readonly answer: AnswerIndex }) =>
    r.checkpoint.answer(v.id, v.answer),
  );
}

export function useVerifyCheckpointMutation() {
  return useRepoMutation('checkpoint.verify', (r, draft: CheckpointDraft) => r.checkpoint.verify(draft));
}

export function useSetCheckpointMutation() {
  return useRepoMutation('checkpoint.set', (r, draft: CheckpointDraft) => r.checkpoint.set(draft));
}
