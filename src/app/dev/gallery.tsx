/**
 * The Screen_Gallery route (Requirement 84). It exists in development builds only: in production
 * `__DEV__` is false, so the lazy import is dropped from the bundle and the route sends the User on
 * to the start (84.4).
 */
import { Redirect } from 'expo-router';
import { lazy, Suspense } from 'react';

const Gallery = __DEV__ ? lazy(() => import('@/gallery/GalleryScreen')) : null;

export default function GalleryRoute() {
  if (Gallery === null) return <Redirect href="/" />;
  return (
    <Suspense fallback={null}>
      <Gallery />
    </Suspense>
  );
}
