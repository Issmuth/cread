/**
 * The face on the Card_Screen while it is open (22.6 to 22.9, 22.12, 22.13, 26.7).
 *
 * `choice` is the chosen face, `photo` the Kept_Photo the screen shows. On the sign-up step a picked
 * photo becomes the Kept_Photo at once and "take it off" deletes it at once (22.7, 22.13). In
 * Edit_Mode both wait for "Save my card", so leaving by Back keeps the photo on the device and the
 * User's face everywhere as they were (26.7). `commit()` applies what waits and returns the face to
 * store; the save calls it after the Repository_Layer has taken the card. The photo is picked through
 * the system's square crop, and whether it is toned after dark waits for the save too.
 */
import { useCallback, useRef, useState } from 'react';

import { cropToSquare192, deleteKeptPhoto, pickPhoto, saveKeptPhoto } from '@/device';
import type { FaceChoice, FaceColourName } from '@/domain';
import type { Face } from '@/state/onboarding';
import { useUiStore } from '@/state/ui';

export type UploadOutcome = 'done' | 'cancelled' | 'failed';

export interface FaceDraft {
  readonly choice: FaceChoice;
  /** The photo on the upload button, or `null` when none is kept. */
  readonly photo: string | null;
  readonly chooseColour: (colour: FaceColourName) => void;
  /** The upload button: puts a kept photo back on, else opens the photo picker (22.7, 22.12). */
  readonly upload: () => Promise<UploadOutcome>;
  /** "take it off" (22.13). */
  readonly takeOff: () => void;
  /** Whether the photo is toned after dark. */
  readonly toned: boolean;
  readonly setToned: (toned: boolean) => void;
  readonly commit: () => Promise<Face>;
}

const COAL: FaceChoice = { kind: 'colour', colour: 'coal' };

/** The saved face, Coal while none is saved or the saved photo is gone (22.6). */
export function startingFace(saved: Face | FaceChoice | null, photo: string | null): FaceChoice {
  if (saved === null) return COAL;
  if (saved.kind === 'photo') return photo === null ? COAL : { kind: 'photo' };
  return { kind: 'colour', colour: saved.colour };
}

export function useFaceDraft(editing: boolean, saved: Face | FaceChoice | null): FaceDraft {
  const [photo, setPhoto] = useState<string | null>(() => useUiStore.getState().keptPhotoPath);
  const [choice, setChoice] = useState<FaceChoice>(() => startingFace(saved, useUiStore.getState().keptPhotoPath));
  const [toned, setToned] = useState(() => useUiStore.getState().keptPhotoToned);
  const picking = useRef(false);

  const chooseColour = useCallback((colour: FaceColourName) => setChoice({ kind: 'colour', colour }), []);

  const upload = useCallback(async (): Promise<UploadOutcome> => {
    if (photo !== null && choice.kind === 'colour') {
      setChoice({ kind: 'photo' });
      return 'done';
    }
    if (picking.current) return 'cancelled';
    picking.current = true;
    try {
      const picked = await pickPhoto({ square: true });
      if (picked.kind === 'cancelled') return 'cancelled';
      if (picked.kind !== 'ok') return 'failed';
      const crop = await cropToSquare192(picked.picture.uri);
      if (crop.kind !== 'ok') return 'failed';
      let uri = crop.uri;
      if (!editing) {
        const kept = await saveKeptPhoto(crop.uri);
        if (kept.kind !== 'ok') return 'failed';
        uri = kept.path;
      }
      setPhoto(uri);
      setChoice({ kind: 'photo' });
      return 'done';
    } finally {
      picking.current = false;
    }
  }, [photo, choice.kind, editing]);

  const takeOff = useCallback(() => {
    if (!editing) deleteKeptPhoto();
    setPhoto(null);
    setChoice(COAL);
  }, [editing]);

  const commit = useCallback(async (): Promise<Face> => {
    useUiStore.getState().update({ keptPhotoToned: toned });
    let path = photo;
    if (photo !== useUiStore.getState().keptPhotoPath) {
      if (photo === null) deleteKeptPhoto();
      else {
        const kept = await saveKeptPhoto(photo);
        if (kept.kind !== 'ok') throw kept.error;
        path = kept.path;
        setPhoto(path);
      }
    }
    if (choice.kind === 'photo' && path !== null) return { kind: 'photo', path };
    return { kind: 'colour', colour: choice.kind === 'colour' ? choice.colour : 'coal' };
  }, [photo, choice, toned]);

  return { choice, photo, chooseColour, upload, takeOff, toned, setToned, commit };
}
