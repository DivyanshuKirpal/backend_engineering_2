// pageModule (F11): loads a route's page module and, before it shows, the
// page's own style sheets, so it never shows unstyled. A failure becomes the
// error RouteError recognises as a page that didn't load. The router's lazy()
// and the admin pages' React.lazy both use it.

import { loadStyle } from '../views/loadStyle.js';

export async function pageModule(row) {
  try {
    const page = await row.load();
    if (page.styles) await Promise.all(page.styles.map(loadStyle));
    return page;
  } catch (cause) {
    throw Object.assign(new Error('This page didn\'t load'), { pageLoad: true, cause });
  }
}
