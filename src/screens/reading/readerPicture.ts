/** How a reader is pictured on the reading screens: a member photo, the User's face or a letter. */
import type { AvatarPicture, AvatarTone } from '@/components/cards';
import { photoSourceOf } from '@/data/assets/memberPhotos';
import type { FaceChoice, ReaderAvatar } from '@/domain';
import { useReaderCard } from '@/query';

/** The face drawn before the reader card has loaded: the first colour of the face picker. */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

export function pictureOf(avatar: ReaderAvatar, face: FaceChoice): AvatarPicture {
  if (avatar.kind === 'self') return { kind: 'face', choice: face };
  const source = avatar.kind === 'photo' ? photoSourceOf(avatar.photo) : null;
  if (source !== null) return { kind: 'photo', source };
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
