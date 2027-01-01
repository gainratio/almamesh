/**
 * The sample chart on the landing page. It drives the hero's moving backdrop
 * and the example card, so the page shows a real chart without downloading the
 * ~38 MB engine.
 *
 * `demoChart.json` is the engine's own output for a made-up birth (London, 10
 * March 1972, 08:15 UTC). `demoChart.test.ts` holds it to the golden file the
 * backend tests use.
 *
 * The engine import below is types only and is erased at build time.
 */
import type { SiderealChart } from '@almamesh/browser/types'

import demoChart from './demoChart.json'

export const DEMO_CHART: SiderealChart = demoChart
