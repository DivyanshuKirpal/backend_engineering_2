// LegacyPage (F5 to F11): runs a page that isn't converted to React yet,
// unchanged, inside the React shell. The strangler pattern: React owns the
// shell, and the old page modules keep working until each one is converted.
//
// A page module exports mount(outlet, ctx, layoutApi), which draws the page
// with the old view functions and returns its unmount (or { unmount, update }).
// LegacyPage mounts it into the layout's <main> itself, not into a wrapper of
// its own, so the page's elements sit exactly where they did (the markup
// comparison and the CSS rely on it). React renders nothing else there.
//
// On each navigation that keeps this page (same route, same params): the
// page's update(ctx) when it has one, as when a tab changes ?tab=; otherwise
// the page is mounted afresh, as the old router did. Another route renders
// another component, so React unmounts this one, and the page with it.
//
// Layout effects run before the browser paints, so the page never shows half
// drawn; a page that throws while mounting reaches the route's error element.

import { useLayoutEffect, useRef } from 'react';
import { useLocation, useParams } from 'react-router';
import { useLayout } from './layouts/LayoutContext.js';
import { useShell } from './ShellContext.js';

export function LegacyPage({ page, route }) {
  const layout = useLayout();
  const { pageShown } = useShell();
  const location = useLocation();
  const params = useParams();
  const mounted = useRef(null); // { params, unmount, update }

  useLayoutEffect(() => {
    const { outlet } = layout;
    const ctx = {
      path: location.pathname,
      params,
      query: Object.fromEntries(new URLSearchParams(location.search)),
      title: route.title,
      pattern: route.path,
    };
    const same = JSON.stringify(params);
    const current = mounted.current;
    if (current?.update && current.params === same) {
      current.update(ctx);
      return;
    }
    current?.unmount?.();
    mounted.current = null;
    let result;
    try {
      result = page.mount(outlet, ctx, layout.api);
    } catch (err) {
      outlet.replaceChildren();
      throw err;
    }
    mounted.current = {
      params: same,
      unmount: typeof result === 'function' ? result : result?.unmount,
      update: typeof result === 'object' ? result?.update : undefined,
    };
    pageShown({ key: location.key, title: page.title?.(ctx) ?? route.title, outlet, hash: location.hash });
  }, [layout, location, params, page, route, pageShown]);

  // Unmounting the component unmounts the page
  useLayoutEffect(() => () => {
    mounted.current?.unmount?.();
    mounted.current = null;
  }, []);

  return null;
}
