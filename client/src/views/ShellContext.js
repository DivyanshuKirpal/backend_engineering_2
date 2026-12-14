// The page's side of a page change (F5). A page calls pageShown() once it has
// drawn; Root then sets the title and, after a navigation, scrolls to the top
// and moves focus to the page's h1, as the old router did.
//   pageShown({ key, title, outlet, hash })
//     key     the location's key, to tell the first page load from a navigation
//     title   the page's title, without " · Orichal"
//     outlet  the element the page drew into, where its h1 is
//     hash    the address's #fragment: with one, the page doesn't scroll to the top

import { createContext, useContext } from 'react';

export const ShellContext = createContext({ pageShown() {} });

export const useShell = () => useContext(ShellContext);
