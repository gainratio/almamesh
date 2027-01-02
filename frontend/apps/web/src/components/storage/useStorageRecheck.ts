import { useCallback, useRef, useState } from 'react';
import { checkPortableStorageAgain, siteStorageBlocked, useLanguageStore } from '@almamesh/store';
import { safeWarn } from '@almamesh/shared-types';
import { requestPersistentStorage } from '../../lib/storagePermission';

export type RecheckStatus = 'idle' | 'checking' | 'still-blocked';

export interface StorageRecheck {
  /** Whole-site storage refused (localStorage throws), as of the last check. */
  readonly siteBlocked: boolean;
  readonly status: RecheckStatus;
  /** Try storage again. While it is still refused, load the page again. */
  readonly checkAgain: () => Promise<void>;
  /** Ask for persistent storage (a real prompt in Firefox), then check again. */
  readonly allowStorage: () => Promise<void>;
}

/** Marks the history entry: nothing else outlives a reload while storage is refused. */
const CHECKED_KEY = 'almameshStorageChecked';

function checkedBeforeReload(): boolean {
  return window.history.state?.[CHECKED_KEY] === true;
}

/**
 * Chromium keeps refusing until the page is loaded again, also after the visitor
 * has allowed storage. The new page opens the app, or says that it is still blocked.
 * The address carries the chosen language over, because nothing else can keep it.
 */
function checkWithReload(): void {
  const url = new URL(window.location.href);
  url.searchParams.set('lang', useLanguageStore.getState().language);
  window.history.replaceState({ ...window.history.state, [CHECKED_KEY]: true }, '', url);
  window.location.reload();
}

async function storageAllowed(askFirst: boolean): Promise<boolean> {
  try {
    if (askFirst) await requestPersistentStorage();
    return (await checkPortableStorageAgain()) !== 'blocked' && !siteStorageBlocked();
  } catch (error) {
    safeWarn('storage.opfs_unavailable', error);
    return false;
  }
}

export function useStorageRecheck(): StorageRecheck {
  const [siteBlocked, setSiteBlocked] = useState(siteStorageBlocked);
  const [status, setStatus] = useState<RecheckStatus>(() => (checkedBeforeReload() ? 'still-blocked' : 'idle'));
  const running = useRef(false);

  const run = useCallback(async (askFirst: boolean) => {
    if (running.current) return;
    running.current = true;
    setStatus('checking');
    // Stays "Checking…" until the new page takes over.
    if (!(await storageAllowed(askFirst))) return checkWithReload();
    running.current = false;
    setSiteBlocked(false);
    setStatus('idle');
  }, []);

  const checkAgain = useCallback(() => run(false), [run]);
  const allowStorage = useCallback(() => run(true), [run]);
  return { siteBlocked, status, checkAgain, allowStorage };
}
