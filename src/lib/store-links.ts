export const stores = [
  { key: 'googlePlay', name: 'Google Play', example: 'https://play.google.com/store/apps/details?id=…' },
  { key: 'appStore', name: 'App Store', example: 'https://apps.apple.com/app/id…' },
] as const;

export type Store = typeof stores[number]['key'];
export type StoreLinks = Record<Store, { url: string; visible: boolean }>;

// Validate both form input and public Firestore data before creating a link.
export function listingUrl(store: Store, value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const listing = store === 'googlePlay'
      ? url.hostname === 'play.google.com' && /^\/store\/apps\/details\/?$/.test(url.pathname)
        && /^[\w]+(?:\.[\w]+)+$/.test(url.searchParams.get('id') ?? '')
      : url.hostname === 'apps.apple.com' && /^\/(?:[a-z]{2}\/)?app\/(?:[^/]+\/)?id\d+\/?$/i.test(url.pathname);
    return listing ? url.href : null;
  } catch {
    return null;
  }
}

export function readStoreLinks(value?: Partial<StoreLinks>): StoreLinks {
  function read(key: Store) {
    const data = value?.[key];
    return { url: typeof data?.url === 'string' ? data.url : '', visible: data?.visible === true };
  }
  return { googlePlay: read('googlePlay'), appStore: read('appStore') };
}

export function publicStoreLinks(value?: Partial<StoreLinks>) {
  const links = readStoreLinks(value);
  return stores.flatMap(({ key, name }) => {
    const url = links[key].visible && listingUrl(key, links[key].url);
    return url ? [{ key, name, url }] : [];
  });
}
