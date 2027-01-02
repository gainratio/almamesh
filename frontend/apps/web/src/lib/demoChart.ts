/**
 * The sample chart on the landing page. It drives the hero's moving backdrop
 * and the example card, so the page shows a real chart without downloading the
 * chart program.
 *
 * `demoChart.json` is the engine's output for a made-up birth (London, 10 March
 * 1972, 08:15 UTC), without the parts the page does not show: the yogas, the
 * navamsa and the other eight mahadashas. `demoChart.test.ts` holds the rest to
 * the golden file the backend tests use.
 *
 * The engine import below is types only and is erased at build time.
 */
import type { SiderealChart } from '@almamesh/browser/types'

import demoChart from './demoChart.json'

export const DEMO_CHART: SiderealChart = demoChart
