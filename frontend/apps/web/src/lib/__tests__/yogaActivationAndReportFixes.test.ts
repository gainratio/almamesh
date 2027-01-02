import { describe, expect, it } from 'vitest';
import type { YogaDashaActivation } from '@almamesh/browser/types';
import i18n from '../../i18n/config';
import { sayActivation } from '../yogaActivation';
import { buildEvidenceLedger } from '../evidence';
import { buildEvidenceSection } from '../../components/report-pdf/buildEvidenceSection';
import { buildTransitsSection } from '../../components/report-pdf/buildComprehensiveSections';
import { nearCuspChart } from '../evidence/__tests__/evidenceFixtures';
import { TRANSIT_CTX } from '../../test/predictiveFixtures';

const REAL_YOGA_OBSERVATION = `yoga:${nearCuspChart().yogas[0]!.name}`;

describe('sayActivation', () => {
  const TOUCHED_IN_EVERY_WAY: YogaDashaActivation = {
    status: 'direct',
    direct_lords: [
      { level: 'maha', lord: 'jupiter' },
      { level: 'antar', lord: 'moon' },
    ],
    dispositor_chains: [{ level: 'pratyantar', lord: 'ketu', chain: ['ketu', 'mercury', 'venus'] }],
    aspect_links: [
      { level: 'maha', lord: 'jupiter', target: 'sun', house_offset: 5 },
      { level: 'antar', lord: 'moon', target: 'venus', house_offset: 1 },
    ],
    mitigating_factors: [
      { kind: 'combust', planet: 'venus' },
      { kind: 'dusthana', planet: 'sun', house: 8 },
      { kind: 'lagna_near_cusp' },
    ],
  };

  it.each([
    [
      'en',
      'Active now. Runs a current period: Jupiter (Mahā-daśā); the Moon (Antar-daśā). ' +
        'Linked by the signs they are in: Ketu → Mercury → Venus (Pratyantar-daśā). ' +
        'Linked by an aspect: Jupiter (Mahā-daśā) looks at the Sun, in the 5th house from it; ' +
        'the Moon (Antar-daśā) is with Venus. ' +
        'Also note: Venus is too close to the Sun; the Sun is in the 8th house, a difficult one; ' +
        'the rising sign is close to its edge.',
    ],
    [
      'es',
      'Activo ahora. Rige un período en curso: Júpiter (Mahā-daśā); la Luna (Antar-daśā). ' +
        'Unido por los signos en que están: Ketu → Mercurio → Venus (Pratyantar-daśā). ' +
        'Unido por un aspecto: Júpiter (Mahā-daśā) mira el Sol, en la casa 5 desde ahí; ' +
        'la Luna (Antar-daśā) está con Venus. ' +
        'Ten en cuenta también: Venus está demasiado cerca del Sol; el Sol está en la casa 8, ' +
        'una casa difícil; el signo ascendente está cerca de su borde.',
    ],
  ])('says in %s which running periods touch the yoga, and how', (locale, sentence) => {
    expect(sayActivation(TOUCHED_IN_EVERY_WAY, i18n.getFixedT(locale, 'report'))).toBe(sentence);
  });

  it.each(['en', 'es', 'pt', 'hi'])('says only the status in %s when no period does', (locale) => {
    const quiet: YogaDashaActivation = {
      status: 'dormant',
      direct_lords: [],
      dispositor_chains: [],
      aspect_links: [],
      mitigating_factors: [],
    };
    const t = i18n.getFixedT(locale, 'report');
    expect(sayActivation(quiet, t)).toBe(
      t('yogas.sentence.one', { only: t('yogas.activation.status.dormant') }),
    );
  });
});

describe('buildEvidenceSection — explicit per-row and section-level diagnostics', () => {
  const tr = i18n.getFixedT('en', 'report');

  it('distinguishes withheld reflection, rejected citation, and model-omitted rows', () => {
    const ledger = buildEvidenceLedger(nearCuspChart(), {
      readings: [
        { observation_id: 'lagna', interpretation: 'You will get married in 2027.' },
        {
          observation_id: REAL_YOGA_OBSERVATION,
          interpretation: 'Steady collaborative synthesis.',
          also_cites: ['dignity:pluto'],
        },
      ],
    });
    const section = buildEvidenceSection(ledger, tr, undefined, { hasReading: true });
    const lagnaRow = section.rows.find((r) => r.observationId === 'lagna');
    const yogaRow = section.rows.find((r) => r.observationId === REAL_YOGA_OBSERVATION);
    const dashaRow = section.rows.find((r) => r.observationId.startsWith('dasha:maha:'));

    expect(lagnaRow?.interpretation).toContain('withheld for non-reflective phrasing');
    expect(yogaRow?.interpretation).toContain('citing an uncomputed factor');
    expect(dashaRow?.interpretation).toContain('No separate annotation was returned');
  });

  it('surfaces annotation generation failure on empty rows and in rejectedNote', () => {
    const ledger = buildEvidenceLedger(nearCuspChart(), undefined);
    const section = buildEvidenceSection(ledger, tr, undefined, {
      hasReading: true,
      annotationError: 'ai.provider.rate_limited',
    });
    expect(section.rows[0]?.interpretation).toContain('annotation request did not complete');
    expect(section.rejectedNote).toContain('ai.provider.rate_limited');
  });
});

describe('buildTransitsSection — Pratyantar fusion, chronological slow hits, and timestamp', () => {
  it('sorts slow hits chronologically, exposes Pratyantar lord + Moon house, and stamps timezone', () => {
    const tr = i18n.getFixedT('en', 'report');
    const tp = i18n.getFixedT('en', 'predictive');
    const ctx = {
      ...TRANSIT_CTX,
      gochara: {
        ...TRANSIT_CTX.gochara,
        instant: '2026-11-25T05:31:00Z',
      },
      slow_hits: [
        {
          graha: 'saturn' as const,
          kind: 'return' as const,
          natal_point: 'natal_saturn',
          exact: '2033-01-31T00:00:00Z',
          severity: 'challenging' as const,
        },
        {
          graha: 'jupiter' as const,
          kind: 'sign_ingress' as const,
          natal_point: 'moon',
          exact: '2031-07-03T00:00:00Z',
          severity: 'supportive' as const,
        },
      ],
      fusion: {
        ...TRANSIT_CTX.fusion,
        antar_lord: 'venus' as const,
        antar_lord_transit_house_from_moon: 2,
        pratyantar_lord: 'ketu' as const,
        pratyantar_lord_transit_house_from_moon: 7,
      },
    };
    const section = buildTransitsSection(ctx, { tr, tp });
    expect(section.slowHits.rows[0]?.cells[0]).toContain('2031');
    expect(section.slowHits.rows[1]?.cells[0]).toContain('2033');
    const pratyantar = section.fusion.find((item) => item.label === 'Pratyantar lord');
    expect(pratyantar?.value).toContain('Ketu');
    expect(pratyantar?.value).toContain('house 7');
    expect(section.asOf).toMatch(/\([A-Za-z0-9_+-]+(?:\/[A-Za-z0-9_+-]+)*\)|UTC/);
  });
});
