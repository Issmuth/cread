/** How a reader is pictured on the Races group's screens: a member photo, the User's face (22.10) or a letter. */
import type { AvatarPicture } from '@/components/cards';
import { photoSourceOf } from '@/data/assets/memberPhotos';
import type { FaceChoice, ReaderAvatar } from '@/domain';
import { useReaderCard } from '@/query';

/** The face drawn before the reader card has loaded: the first colour of the face picker (22.6). */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

export function racePictureOf(avatar: ReaderAvatar, face: FaceChoice): AvatarPicture {
  if (avatar.kind === 'self') return { kind: 'face', choice: face };
  if (avatar.kind === 'photo') {
    const source = photoSourceOf(avatar.photo);
    return source !== null ? { kind: 'photo', source } : { kind: 'letter', letter: '' };
  }
  return { kind: 'letter', letter: avatar.letter, tone: avatar.tone ?? 'plain' };
}

/** `racePictureOf` with the User's own face from the reader card. */
export function useRacePicture(): (avatar: ReaderAvatar) => AvatarPicture {
  const face = useReaderCard().data?.face ?? LOADING_FACE;
  return (avatar) => racePictureOf(avatar, face);
}
