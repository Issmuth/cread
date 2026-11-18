/**
 * How the Today group's screens picture a reader (`.av`): a member photo, the User's own face from
 * the reader card (`.av.face`, 22.10) or a tinted letter avatar.
 */
import type { AvatarPicture } from '@/components/cards';
import { MEMBER_PHOTOS, type MemberPhotoKey } from '@/data/assets/memberPhotos';
import type { FaceChoice, ReaderAvatar } from '@/domain';
import { useReaderCard } from '@/query';

/** Drawn until the reader card has loaded: the first colour of the face picker. */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

const isPhotoKey = (key: string): key is MemberPhotoKey => Object.prototype.hasOwnProperty.call(MEMBER_PHOTOS, key);

export function avatarPicture(avatar: ReaderAvatar, face: FaceChoice): AvatarPicture {
  if (avatar.kind === 'self') return { kind: 'face', choice: face };
  if (avatar.kind === 'photo') {
    return isPhotoKey(avatar.photo) ? { kind: 'photo', source: MEMBER_PHOTOS[avatar.photo] } : { kind: 'letter', letter: '' };
  }
  return { kind: 'letter', letter: avatar.letter, tone: avatar.tone ?? 'plain' };
}

/** `avatarPicture` with the User's face from the reader card. */
export function useAvatarPicture(): (avatar: ReaderAvatar) => AvatarPicture {
  const face = useReaderCard().data?.face ?? LOADING_FACE;
  return (avatar) => avatarPicture(avatar, face);
}
