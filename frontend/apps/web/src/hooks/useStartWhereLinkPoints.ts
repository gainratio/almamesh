import { useLayoutEffect, useRef } from 'react';
import { NavigationType, useLocation, useNavigationType } from 'react-router-dom';

/**
 * Shows a page from its top when a link opens it, or from the part the link
 * names after the `#`. The app swaps pages without loading a new document, so
 * the browser would keep the old scroll position. Back, Forward and a reload
 * keep the place the browser remembers.
 */
export function useStartWhereLinkPoints(): void {
  const opened = useRef({ by: useNavigationType(), part: useLocation().hash.slice(1) });

  useLayoutEffect(() => {
    const { by, part } = opened.current;
    if (by === NavigationType.Pop) return;

    const target = part ? document.getElementById(part) : null;
    if (!target) {
      window.scrollTo(0, 0);
      return;
    }
    target.scrollIntoView();
    // The Tab key goes on from here, as it does after an ordinary `#` link.
    target.focus({ preventScroll: true });
  }, []);
}
