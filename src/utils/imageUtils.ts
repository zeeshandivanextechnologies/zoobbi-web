export const API_BASE_URL = 'https://zoobbi.com/api';

export const DEFAULT_FOOD_IMAGE = '';
export const DEFAULT_HERO_IMAGE = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1000&auto=format&fit=crop&q=80';
export const DEFAULT_LOGO_IMAGE = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=200&auto=format&fit=crop&q=80';
export const DEFAULT_AVATAR_IMAGE = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80';

export function isPlaceholderFoodImage(url?: string | null): boolean {
  if (!url || typeof url !== 'string' || !url.trim()) return true;
  return url.includes('photo-1546069901-ba9599a7e63c') || url.includes('photo-1504674900247-0877df9cc836');
}

export function getDynamicImageUrl(url?: string | null, fallback: string = ''): string {
  if (!url || typeof url !== 'string' || !url.trim()) {
    return fallback;
  }
  const cleanUrl = url.trim();
  if (isPlaceholderFoodImage(cleanUrl) && !fallback) {
    return '';
  }
  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://') || cleanUrl.startsWith('data:')) {
    return cleanUrl;
  }
  if (cleanUrl.startsWith('blob:')) {
    return cleanUrl;
  }
  const path = cleanUrl.startsWith('/') ? cleanUrl : `/${cleanUrl}`;
  const base = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${base}${path}`;
}

