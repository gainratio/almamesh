import { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useLanguageSync } from '../hooks/useLanguageSync';
import { HomeLandingPage, LEGAL_ROUTES, MARKETING_ROUTES } from '../publicRoutes';
import { DatabaseUnavailableNotice } from './DatabaseUnavailableNotice';
import { PageLoadingFallback } from './PageLoadingFallback';
import { StorageGate } from './StorageGate';
import { UpdateBanner } from './UpdateBanner';

/**
 * What startup renders while the browser refuses storage, or the saved data
 * cannot be opened. The public pages need neither, so they work as usual. Every
 * other address needs a chart, so it says what is wrong.
 *
 * UpdateBanner registers the service worker. Without it a visitor stuck here
 * could never be offered the update that fixes what stranded them (and a gate
 * awaiting `serviceWorker.ready` hung in CI).
 */
export function BlockedStartup() {
  useLanguageSync();
  return (
    <>
      <UpdateBanner />
      <BrowserRouter>
        <Suspense fallback={<PageLoadingFallback />}>
          <Routes>
            <Route path="/" element={<><DatabaseUnavailableNotice /><HomeLandingPage /></>} />
            {MARKETING_ROUTES}
            {LEGAL_ROUTES}
            <Route path="*" element={<StorageGate>{null}</StorageGate>} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
}
