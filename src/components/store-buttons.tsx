import { publicStoreLinks, type StoreLinks } from '@/lib/store-links';

export function StoreButtons({ links }: { links?: Partial<StoreLinks> }) {
  const buttons = publicStoreLinks(links);
  if (!buttons.length) return null;

  return (
    <div className="store-buttons">
      {buttons.map(({ key, name, url }) => (
        <a key={key} href={url} target="_blank" rel="noopener noreferrer" dir="ltr">
          <svg width="20" height="22" viewBox="0 0 24 24" aria-hidden="true">
            {key === 'googlePlay' ? <>
              <path fill="#42a5f5" d="M3 1.5 13.5 12 3 22.5Q2.5 22 2.5 21V3Q2.5 2 3 1.5Z"/>
              <path fill="#34a853" d="M3 1.5Q4 .6 5.5 1.5L18 8.5 13.5 12Z"/>
              <path fill="#ea4335" d="M3 22.5Q4 23.4 5.5 22.5L18 15.5 13.5 12Z"/>
              <path fill="#fbbc04" d="M13.5 12 18 8.5 22 11Q23 12 22 13L18 15.5Z"/>
            </> : (
              <path fill="currentColor" d="M16.8 1c.1 1.3-.5 2.7-1.3 3.6-.9 1-2.1 1.7-3.4 1.6-.2-1.3.5-2.7 1.3-3.5C14.3 1.7 15.8 1 16.8 1ZM20.9 8.3c-3.9 2.2-3.5 7.3.6 9-.7 1.9-2.9 5.7-5 5.7-1.3 0-2.3-.9-4-.9-1.8 0-2.8.9-4 .9C6 23 2.7 17.3 2.7 12.8c0-3.9 2.4-6.5 5.6-6.5 1.5 0 3 1 4.1 1 1 0 2.8-1.1 4.4-1.1 1.7 0 3.1.7 4.1 2.1Z"/>
            )}
          </svg>
          {name}
        </a>
      ))}
    </div>
  );
}
