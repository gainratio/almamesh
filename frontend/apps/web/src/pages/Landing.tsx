import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LandingNav,
  Hero,
  MoreAboutLink,
  WhatSection,
  WhatYouCanDoSection,
  ComparisonSection,
  HowItWorksSection,
  WhoSection,
  WhereItWorksSection,
  FounderNote,
  TrustSection,
  FinalCta,
  LandingFooter,
} from '../components/features/landing';

/**
 * The AlmaMesh marketing splash, rendered at `/` for first-time visitors
 * (outside `AppLayout` — it owns its own full-bleed chrome). It explains what
 * AlmaMesh is and why it's different, and routes the curious into onboarding.
 *
 * Engine-respect: this page is intentionally engine-free. It NEVER imports
 * `@almamesh/browser` at runtime — the signature hero force-field is driven by a
 * static `DEMO_CHART` fixture, so a bouncing visitor downloads nothing of the
 * ~38 MB engine. The bootstrap is deferred and only prewarmed once the visitor
 * shows intent on a "Make my chart" CTA (see `usePrewarmEngineOnIntent`).
 */
export interface LandingProps {
  readonly variant: 'home' | 'welcome';
}

export default function Landing({ variant }: LandingProps): ReactElement {
  // Establish the `landing` namespace as the page default so nested sections
  // resolve their keys without repeating the namespace prefix.
  useTranslation('landing');

  return (
    // Wide letter-spacing pulls Devanagari letters off their connecting line.
    <div className="min-h-screen bg-observatory font-sans text-text-primary antialiased [&:lang(hi)_*]:tracking-normal">
      <LandingNav />
      <main>
        <Hero>{variant === 'home' && <MoreAboutLink />}</Hero>
        {variant === 'welcome' && (
          <>
            <WhatSection />
            <WhatYouCanDoSection />
            <ComparisonSection />
            <HowItWorksSection />
            <WhoSection />
            <WhereItWorksSection />
            <FounderNote />
            <TrustSection />
            <FinalCta />
          </>
        )}
      </main>
      <LandingFooter />
    </div>
  );
}
