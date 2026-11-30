import { MEMBER_PHOTOS, photoSourceOf } from './memberPhotos';

describe('photoSourceOf (backend decision I64)', () => {
  it('shows a bundled member photo, a signed https picture, and nothing else', () => {
    expect(photoSourceOf('iris')).toBe(MEMBER_PHOTOS.iris);
    expect(photoSourceOf('https://cdn.example/uploads/r/1.jpg?exp=1&sig=s')).toEqual({ uri: 'https://cdn.example/uploads/r/1.jpg?exp=1&sig=s' });
    expect(photoSourceOf('upload:uploads/r/1.jpg')).toBeNull();
    expect(photoSourceOf('http://insecure.example/x.jpg')).toBeNull();
    expect(photoSourceOf('nobody')).toBeNull();
  });
});
