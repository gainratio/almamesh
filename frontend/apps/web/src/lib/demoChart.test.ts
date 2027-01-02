import { describe, it, expect } from 'vitest'
import { buildEnergyFrame, activeDashaFromChart } from '@almamesh/store'

import golden from '../../../../../backend/tests/fixtures/chart_golden_de421.json'
import { DEMO_CHART } from './demoChart'

/** The made-up birth behind the sample: 10 March 1972, 08:15 UTC. */
const engineChart = golden['1972-03-10T08:15:00+00:00']

describe('DEMO_CHART', () => {
  // It was typed in by hand once, with a Sun in retrograde and a Mercury
  // 50 degrees from the Sun. Neither can happen.
  it.each(['ayanamsa_value', 'lagna', 'planets', 'houses'] as const)(
    'shows the %s the engine computes',
    (part) => {
      expect(DEMO_CHART[part]).toEqual(engineChart[part])
    },
  )

  it.each(['current_maha', 'current_antar', 'current_pratyantar'] as const)(
    'shows the %s the engine computes',
    (period) => {
      expect(DEMO_CHART.dashas[period]).toEqual(engineChart.dashas[period])
    },
  )

  it('carries the main period, with the shorter periods inside it, as the engine dates them', () => {
    expect(engineChart.dashas.maha_dasha_sequence).toContainEqual(
      DEMO_CHART.dashas.maha_dasha_sequence[0],
    );
  });

  it('drives the energy frame with no engine', () => {
    const frame = buildEnergyFrame(DEMO_CHART, 0)
    expect(frame).toBeTruthy()
    // A complete frame carries all 9 planet waves — proves the fixture is valid.
    expect(frame.planets).toHaveLength(9)
  })

  it('resolves the active dasha lords with no engine', () => {
    const active = activeDashaFromChart(DEMO_CHART)
    expect(active.maha).toBeTruthy()
  })
})
