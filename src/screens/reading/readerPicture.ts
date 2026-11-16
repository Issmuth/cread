/** How a reader is pictured on the reading screens: a member photo, the User's face or a letter. */
import type { AvatarPicture, AvatarTone } from '@/components/cards';
import { MEMBER_PHOTOS, type MemberPhotoKey } from '@/data/assets/memberPhotos';
import type { FaceChoice, ReaderAvatar } from '@/domain';
import { useReaderCard } from '@/query';

/** The face drawn before the reader card has loaded: the first colour of the face picker. */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

const isPhotoKey = (key: string): key is MemberPhotoKey => Object.prototype.hasOwnProperty.call(MEMBER_PHOTOS, key);

export function pictureOf(avatar: ReaderAvatar, face: FaceChoice): AvatarPicture {
  if (avatar.kind === 'self') return { kind: 'face', choice: face };
  if (avatar.kind === 'photo' && isPhotoKey(avatar.photo)) return { kind: 'photo', source: MEMBER_PHOTOS[avatar.photo] };
  if (avatar.kind === 'letter') {
    const tone: AvatarTone = avatar.tone ?? 'plain';
    return { kind: 'letter', letter: avatar.letter, tone };
  }
  return { kind: 'letter', letter: '' };
}

/** `pictureOf` with the User's own face from the reader card. */
export function useReaderPicture(): (avatar: ReaderAvatar) => AvatarPicture {
  const card = useReaderCard();
  const face = card.data?.face ?? LOADING_FACE;
  return (avatar) => pictureOf(avatar, face);
}

/** The User's own face, for the `.av.face` pins. */
export function useSelfPicture(): AvatarPicture {
  const card = useReaderCard();
  return { kind: 'face', choice: card.data?.face ?? LOADING_FACE };
}
