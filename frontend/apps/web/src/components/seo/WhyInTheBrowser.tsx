import type { ReactElement } from 'react';

/** The same section on all six calculator pages: what stays on the device, and the one thing that does not. */
export function WhyInTheBrowser(): ReactElement {
  return (
    <>
      <h2 className="mt-10 text-2xl font-semibold">Why compute it in the browser?</h2>
      <p className="mt-4 text-text-secondary">
        Birth details are sensitive. Your birth date, birth time and chart stay on your device unless you turn on the
        optional AI. The place name you type goes to Open-Meteo, a free place-search service, together with the
        language of the page. There is no account, and the app keeps working offline after the first load. The engine
        is open source, so the calculation can be inspected rather than trusted on faith.
      </p>
    </>
  );
}
