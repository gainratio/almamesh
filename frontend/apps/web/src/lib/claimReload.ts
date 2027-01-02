/**
 * Whether this tab may reload itself because of `reason`. Yes, once: a page
 * that is still broken afterwards shows its error screen, which has a button.
 *
 * Never while the browser refuses `sessionStorage`. Nothing would remember the
 * first reload there, so a page that stays broken would reload for ever.
 */
export function claimReload(reason: string): boolean {
  try {
    if (sessionStorage.getItem(reason) !== null) return false;
    sessionStorage.setItem(reason, '1');
    return true;
  } catch {
    return false;
  }
}
