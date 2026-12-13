import { useLayoutEffect } from 'react';

export function usePageTitle(href: string, title: string) {
  useLayoutEffect(() => {
    document.title = title + ' · Juice UI';
    if (location.hash !== href) history.replaceState(history.state, '', href);
  }, [href, title]);
}
