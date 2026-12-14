// ReactPage (F6): runs a page that is a React component (the page module's
// default export). The page renders inside the layout's <main> like any child
// route; this wrapper tells Root when it has drawn, as LegacyPage does for the
// old pages, so Root sets the title, scrolls and moves focus to the h1:
// - on the first render;
// - when the path changes (another legal page, another market): the page's
//   component is keyed by the path, so React mounts it afresh;
// - when a link to the same address is followed again.
// A change of the query alone is the page's own business (a tab, a filter),
// so focus stays where it was, as with the old pages' update().

import { useLayoutEffect, useRef } from 'react';
import { useLocation, useParams } from 'react-router';
import { useLayout } from './layouts/LayoutContext.js';
import { useShell } from './ShellContext.js';

export function ReactPage({ page, route }) {
  const { default: Page } = page;
  const layout = useLayout();
  const { pageShown } = useShell();
  const location = useLocation();
  const params = useParams();
  const last = useRef(null);

  useLayoutEffect(() => {
    const before = last.current;
    last.current = location;
    if (before && before.pathname === location.pathname && before.search !== location.search) return;
    const ctx = {
      path: location.pathname,
      params,
      query: Object.fromEntries(new URLSearchParams(location.search)),
      title: route.title,
      pattern: route.path,
    };
    pageShown({ key: location.key, title: page.title?.(ctx) ?? route.title, outlet: layout.outlet, hash: location.hash });
  }, [layout, location, params, page, route, pageShown]);

  return <Page key={location.pathname} />;
}
