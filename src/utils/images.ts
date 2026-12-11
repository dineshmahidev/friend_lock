/**
 * Portrait photos are remote while there is no backend media library.
 * Swap this helper for backend CDN URLs once Laravel serves uploads.
 */
const UNSPLASH = 'https://images.unsplash.com/photo-';

export const portrait = (id: string, width = 900, height = 1200): string =>
  `${UNSPLASH}${id}?auto=format&fit=crop&w=${width}&h=${height}&q=80`;

export const avatar = (id: string, size = 200): string => portrait(id, size, size);
