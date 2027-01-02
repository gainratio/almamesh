import { Route } from 'react-router-dom'
import { AnimatedPage } from './components/AnimatedPage'
import { lazyWithRetry } from './lib/lazyWithRetry'

/**
 * The pages that work without storage on this device: the landing page, the
 * calculator pages and the legal pages. App shows them beside the chart pages,
 * and BlockedStartup shows them while the browser refuses storage.
 */
export const HomeLandingPage = lazyWithRetry(async () => {
  const { default: Landing } = await import('./pages/Landing')
  return { default: () => <Landing variant="home" /> }
}, 'Landing')
const WelcomeLandingPage = lazyWithRetry(async () => {
  const { default: Landing } = await import('./pages/Landing')
  return { default: () => <Landing variant="welcome" /> }
}, 'Landing')
const FreeKundliPage = lazyWithRetry(() => import('./pages/FreeKundli'), 'FreeKundli')
const BirthChartPage = lazyWithRetry(() => import('./pages/BirthChart'), 'BirthChart')
const NakshatraPage = lazyWithRetry(() => import('./pages/Nakshatra'), 'Nakshatra')
const DashaPage = lazyWithRetry(() => import('./pages/Dasha'), 'Dasha')
const KundliMatchingPage = lazyWithRetry(() => import('./pages/KundliMatching'), 'KundliMatching')
const MuhurtaPage = lazyWithRetry(() => import('./pages/Muhurta'), 'Muhurta')
const PrivacyPolicy = lazyWithRetry(() => import('./pages/legal/PrivacyPolicy'), 'PrivacyPolicy')
const TermsOfService = lazyWithRetry(() => import('./pages/legal/TermsOfService'), 'TermsOfService')
const DataDeletion = lazyWithRetry(() => import('./pages/legal/DataDeletion'), 'DataDeletion')
const HowWeTest = lazyWithRetry(() => import('./pages/legal/HowWeTest'), 'HowWeTest')

/** Full-bleed pages with their own header and footer. None of them boots the engine. */
export const MARKETING_ROUTES = (
  <>
    {/* The shareable landing page. Unlike `/`, it never redirects to a saved chart. */}
    <Route path="/welcome" element={<WelcomeLandingPage />} />
    <Route path="/free-kundli" element={<FreeKundliPage />} />
    <Route path="/birth-chart" element={<BirthChartPage />} />
    <Route path="/nakshatra" element={<NakshatraPage />} />
    <Route path="/dasha" element={<DashaPage />} />
    <Route path="/kundli-matching" element={<KundliMatchingPage />} />
    <Route path="/muhurta" element={<MuhurtaPage />} />
  </>
)

/** These use the app shell's header inside it, and draw their own anywhere else. */
export const LEGAL_ROUTES = (
  <>
    <Route path="/privacy" element={<AnimatedPage><PrivacyPolicy /></AnimatedPage>} />
    <Route path="/terms" element={<AnimatedPage><TermsOfService /></AnimatedPage>} />
    <Route path="/data-deletion" element={<AnimatedPage><DataDeletion /></AnimatedPage>} />
    <Route path="/how-we-test" element={<AnimatedPage><HowWeTest /></AnimatedPage>} />
  </>
)
