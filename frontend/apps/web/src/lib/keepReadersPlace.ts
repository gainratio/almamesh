const fromTop = (element: Element): number => element.getBoundingClientRect().top;

/**
 * Keeps a reader where they are while the app takes over a public page.
 *
 * Those pages arrive as finished HTML, so on a slow phone somebody can be half
 * way down one before the app starts. The app empties the page, shows its
 * loading view and draws the page again, maybe in another language and so with
 * other heights. That is why the place is kept as "this far from that heading".
 *
 * Call it just before the app draws over `page`.
 */
export function keepReadersPlace(page: Element): void {
  const headings = () => Array.from(page.querySelectorAll('main h1, main h2'));
  const above = headings().filter((heading) => fromTop(heading) < window.innerHeight / 2);
  const nearest = above.at(-1);
  if (window.scrollY === 0 || !nearest) return;

  const distance = fromTop(nearest);
  const { pathname } = window.location;
  const redraw = new MutationObserver(() => {
    if (window.location.pathname !== pathname) {
      redraw.disconnect();
      return;
    }
    const sameHeading = headings()[above.length - 1];
    if (!sameHeading) return;
    redraw.disconnect();
    window.scrollBy(0, fromTop(sameHeading) - distance);
  });
  redraw.observe(page, { childList: true, subtree: true });
}
