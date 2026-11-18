/** How a reader is pictured on the Races group's screens: a member photo, the User's face (22.10) or a letter. */
import type { AvatarPicture } from '@/components/cards';
import { MEMBER_PHOTOS, type MemberPhotoKey } from '@/data/assets/memberPhotos';
import type { FaceChoice, ReaderAvatar } from '@/domain';
import { useReaderCard } from '@/query';

/** The face drawn before the reader card has loaded: the first colour of the face picker (22.6). */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

const isPhotoKey = (key: string): key is MemberPhotoKey => Object.prototype.hasOwnProperty.call(MEMBER_PHOTOS, key);

export function racePictureOf(avatar: ReaderAvatar, face: FaceChoice): AvatarPicture {
  if (avatar.kind === 'self') return { kind: 'face', choice: face };
  if (avatar.kind === 'photo') {
    return isPhotoKey(avatar.photo) ? { kind: 'photo', source: MEMBER_PHOTOS[avatar.photo] } : { kind: 'letter', letter: '' };
  }
  return { kind: 'letter', letter: avatar.letter, tone: avatar.tone ?? 'plain' };
}

/** `racePictureOf` with the User's own face from the reader card. */
export function useRacePicture(): (avatar: ReaderAvatar) => AvatarPicture {
  const face = useReaderCard().data?.face ?? LOADING_FACE;
  return (avatar) => racePictureOf(avatar, face);
}
