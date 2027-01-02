import { describe, expect, it } from 'vitest';
import i18n from '../../../i18n/config';
import { buildEvidenceLedger } from '../../../lib/evidence';
import { GOLDEN } from '../../../test/yogaFixtures';
import { buildEvidenceSection } from '../buildEvidenceSection';

const CHART = GOLDEN['1988-08-08T01:14:00+00:00'];

describe('a yoga in the evidence chapter', () => {
  it.each([
    [
      'en',
      'Dainya Parivartana Yoga forms in this chart. Asks for care · Shows in part.',
      'houses 11, 12, planets Mercury, Moon',
      '63.6%, +2 on a scale from -5 to +6',
    ],
    [
      'es',
      'Dainya Parivartana Yoga se forma en esta carta. Pide cuidado · Se nota en parte.',
      'casas 11, 12, planetas Mercury, Moon',
      '63.6%, +2 en una escala de -5 a +6',
    ],
    [
      'pt',
      'Dainya Parivartana Yoga forma-se neste mapa. Pede cuidado · Aparece em parte.',
      'casas 11, 12, planetas Mercury, Moon',
      '63.6%, +2 em uma escala de -5 a +6',
    ],
    [
      'hi',
      'इस कुंडली में Dainya Parivartana Yoga बनता है। सावधानी माँगता है · कुछ हद तक दिखता है।',
      'भाव 11, 12, ग्रह Mercury, Moon',
      '63.6%, -5 से +6 के पैमाने पर +2',
    ],
  ])('says in %s what kind of yoga it is, in the words of the yoga list', (locale, sentence, measure, strength) => {
    const { rows } = buildEvidenceSection(buildEvidenceLedger(CHART), i18n.getFixedT(locale, 'report'));
    const row = rows.find(({ observationId }) => observationId === 'yoga:Dainya Parivartana Yoga');
    expect(row?.observation).toBe(sentence);
    expect(row?.evidence.join('\n')).toContain(` · ${measure} · `);
    expect(row?.evidence.join('\n')).toContain(` · ${strength} · `);
  });

  it('says only how clearly it shows, for a chart saved before yogas had a kind', () => {
    const [first] = CHART.yogas;
    const old = { ...CHART, yogas: [{ ...first, nature: undefined }] };
    const { rows } = buildEvidenceSection(buildEvidenceLedger(old), i18n.getFixedT('en', 'report'));
    expect(rows.find(({ observationId }) => observationId === `yoga:${first.name}`)?.observation).toMatch(
      /forms in this chart\. Shows (strongly|in part|weakly)\.$/,
    );
  });
});
