import { Suspense, useEffect, useState, type ReactElement, type ReactNode } from 'react'
import { Route, Routes, Navigate, useSearchParams } from 'react-router-dom'
import { useChartLibraryStore } from '@almamesh/store'
import { lazyWithRetry } from './lib/lazyWithRetry'
import { onboardingPerson } from './lib/onboardingPerson'
import { selectPrimaryStoredChart } from './lib/predictive'
import { SetAsideNotice } from './components/SetAsideNotice'
import { InMemoryStorageNotice } from './components/InMemoryStorageNotice'
import { UpdateBanner } from './components/UpdateBanner'
import { EngineOtherTabNotice } from './components/EngineOtherTabNotice'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AnimatedRoutes } from './components/AnimatedRoutes'
import { AnimatedPage } from './components/AnimatedPage'
import { AppLayout } from './components/features/layout/AppLayout'
import { PageLoadingFallback } from './components/PageLoadingFallback'
import { StorageGate } from './components/StorageGate'
import { useOnboardingStatus } from './hooks/useOnboardingStatus'
import { useChatScopeSync } from './hooks/useChatScopeSync'
import { useLanguageSync } from './hooks/useLanguageSync'
import { useRegenerationSubscription } from './hooks/useRegenerationSubscription'
import { useChartReanchor } from './hooks/useChartReanchor'
import OAuthCallbackPage from './pages/OAuthCallback'
import { HomeLandingPage, LEGAL_ROUTES, MARKETING_ROUTES } from './publicRoutes'

/** A page that reads or writes on-device state: explain, don't hang, when storage is blocked. */
function storagePage(element: ReactNode): ReactNode {
  return <AnimatedPage><StorageGate>{element}</StorageGate></AnimatedPage>
}

// Lazy-loaded page components for code splitting. `lazyWithRetry` makes a failed
// chunk import (a stale/poisoned SW cache after a deploy) self-recover — retry
// once, then a single guarded reload — instead of white-screening the route.
const OnboardingPage = lazyWithRetry(() => import('./pages/Onboarding'), 'Onboarding')
const DashboardPage = lazyWithRetry(() => import('./pages/Dashboard'), 'Dashboard')
const PredictivePage = lazyWithRetry(() => import('./pages/Predictive'), 'Predictive')
const LifeDomainPage = lazyWithRetry(() => import('./pages/LifeDomain'), 'LifeDomain')
const MeshPage = lazyWithRetry(() => import('./pages/Mesh'), 'Mesh')
const MeshEdgePage = lazyWithRetry(() => import('./pages/MeshEdge'), 'MeshEdge')
const RectifyPage = lazyWithRetry(() => import('./pages/Rectify'), 'Rectify')
const OnboardingAiPage = lazyWithRetry(() => import('./pages/OnboardingAi'), 'OnboardingAi')
const ReportViewPage = lazyWithRetry(() => import('./pages/ReportView'), 'ReportView')
const SettingsLayout = lazyWithRetry(() => import('./pages/settings/SettingsLayout'), 'SettingsLayout')
const ProfileSettings = lazyWithRetry(() => import('./pages/settings/ProfileSettings'), 'ProfileSettings')
const PeopleSettings = lazyWithRetry(() => import('./pages/settings/PeopleSettings'), 'PeopleSettings')
const PreferencesSettings = lazyWithRetry(() => import('./pages/settings/PreferencesSettings'), 'PreferencesSettings')
const AiSettings = lazyWithRetry(() => import('./pages/settings/AiSettings'), 'AiSettings')
const DataSettings = lazyWithRetry(() => import('./pages/settings/DataSettings'), 'DataSettings')

/**
 * Root path (`/`) routing (single local user, no auth):
 * - Chart exists locally -> redirect to /dashboard (the app shell, as before).
 * - No chart yet -> the marketing splash, rendered OUTSIDE `AppLayout` (no
 *   profile switcher / AI-status chrome) and WITHOUT booting the ~38 MB engine.
 *
 * The landing is a lazy, engine-free chunk; the engine bootstrap is deferred and
 * prewarmed on CTA intent (see `usePrewarmEngineOnIntent` + the auto-boot gate in
 * `AlmaMeshRuntimeProvider`).
 */
function RootRoute() {
  const { hasChart, isLoading } = useOnboardingStatus()

  if (isLoading) {
    return <PageLoadingFallback />
  }

  if (hasChart) {
    return <Navigate to="/dashboard" replace />
  }

  return <HomeLandingPage />
}

/**
 * The setup form makes a person's first chart. For someone who has one it would
 * put a new chart in its place without asking, so they go to theirs instead.
 * Decided once, on the way in: the form saves a chart too, then moves on itself.
 */
function OnboardingRoute(): ReactElement {
  const [link] = useSearchParams()
  const [hasChart] = useState(() => {
    const { charts } = useChartLibraryStore.getState()
    return selectPrimaryStoredChart(charts, onboardingPerson(link)?.id) !== undefined
  })

  return hasChart ? <Navigate to="/dashboard" replace /> : <OnboardingPage />
}

function NotFoundPage(): ReactElement {
  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const meta = existing ?? document.createElement('meta')
    const previousContent = existing?.content

    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    if (!existing) document.head.appendChild(meta)

    return () => {
      if (!existing) meta.remove()
      else if (previousContent !== undefined) existing.content = previousContent
    }
  }, [])

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-4xl text-text-primary">Page not found</h1>
      <p className="mt-4 text-text-secondary">This address is not part of AlmaMesh.</p>
      <a className="mt-8 text-accent-gold hover:text-accent-gold-bright" href="/">
        Return home
      </a>
    </main>
  )
}

/**
 * The observatory app shell + its animated route tree. Everything here is
 * wrapped by `AppLayout` (header chrome + constrained main). The landing page is
 * intentionally NOT part of this group — it owns its own full-bleed chrome.
 */
function AppRoutes() {
  return (
    <AppLayout>
      <AnimatedRoutes>
        <Route path="/onboarding" element={storagePage(<OnboardingRoute />)} />
        <Route path="/onboarding/ai" element={storagePage(<OnboardingAiPage />)} />
        <Route path="/dashboard" element={storagePage(<DashboardPage />)} />
        <Route path="/predictive" element={storagePage(<PredictivePage />)} />
        <Route path="/life/:domain" element={storagePage(<LifeDomainPage />)} />
        <Route path="/mesh" element={storagePage(<MeshPage />)} />
        <Route path="/mesh/:memberId" element={storagePage(<MeshEdgePage />)} />
        <Route path="/rectify/:profileId" element={storagePage(<RectifyPage />)} />
        <Route path="/report" element={storagePage(<ReportViewPage />)} />

        {/* Legacy route redirect */}
        <Route path="/edit-birth-details" element={<Navigate to="/settings/profile" replace />} />

        {/* Settings routes */}
        <Route path="/settings" element={<StorageGate><SettingsLayout /></StorageGate>}>
          <Route path="profile" element={<ProfileSettings />} />
          <Route path="people" element={<PeopleSettings />} />
          <Route path="ai" element={<AiSettings />} />
          <Route path="preferences" element={<PreferencesSettings />} />
          <Route path="data" element={<DataSettings />} />
        </Route>

        {LEGAL_ROUTES}

        <Route path="*" element={<NotFoundPage />} />
      </AnimatedRoutes>
    </AppLayout>
  )
}

function App() {
  useRegenerationSubscription()
  // Move the active chart's one analysis instant to the user's day, so every
  // "As of" (atlas, footer, dasha, PDF, prompt) follows it together.
  useChartReanchor()
  // Mirror the chartLibrary scope wiring: keep the per-profile chat + RAG memory
  // scope in step with the active profile (switch / create / delete).
  useChatScopeSync()
  // Keep i18next + <html lang> in step with the persisted language store, on
  // mount (reflecting the hydrated choice) and on every language switch.
  useLanguageSync()

  return (
    <ErrorBoundary>
      <UpdateBanner />
      <EngineOtherTabNotice />
      <SetAsideNotice />
      <InMemoryStorageNotice />
      <Suspense fallback={<PageLoadingFallback />}>
        {/* `/` is split out of the AppLayout-wrapped group so the marketing
            splash renders full-bleed, outside the app shell. */}
        <Routes>
          <Route path="/" element={<RootRoute />} />
          {MARKETING_ROUTES}
          <Route path="/oauth/callback" element={<StorageGate><OAuthCallbackPage /></StorageGate>} />
          <Route path="*" element={<AppRoutes />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default App
