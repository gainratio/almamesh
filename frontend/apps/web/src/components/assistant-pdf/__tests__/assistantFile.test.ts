import {
  GROUNDING_RULE,
  LAYMAN_CHAT_REGISTER,
  OUTPUT_DISCIPLINE_RULES,
  PRIVACY_RULE,
  REFLECTION_RULE,
  estimateTokens,
} from '@almamesh/llm';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';

import {
  ASSISTANT_CHART,
  ASSISTANT_INPUT,
  BIRTH_DETAILS,
  MANY_YOGAS,
  chartWithManyYogas,
} from '../../../test/assistantFixtures';
import { assistantFileText, buildAssistantFile, type AssistantFileInput } from '../assistantFile';

const oneLine = (text: string): string => text.replace(/\s+/g, ' ');
const textOf = (input: AssistantFileInput): string => assistantFileText(buildAssistantFile(input));
const TEXT = textOf(ASSISTANT_INPUT);

describe('buildAssistantFile', () => {
  it('puts the person first, then the rules, the facts and the questions', () => {
    expect(buildAssistantFile(ASSISTANT_INPUT).sections.map((section) => section.heading)).toEqual([
      'For you',
      'Instructions for the assistant',
      'How this chart was calculated',
      'Ascendant',
      'Planets, periods and yogas',
      'Houses',
      'All major periods',
      'Divisional charts',
      'Strength by sign',
      'Current sky, strengths and life areas',
      'Questions to start with',
    ]);
  });

  it('opens with three short lines and ends with five questions', () => {
    const { sections } = buildAssistantFile(ASSISTANT_INPUT);
    expect(sections[0]!.lines).toHaveLength(3);
    expect(sections.at(-1)!.lines).toHaveLength(5);
    expect(sections.at(-1)!.lines[0]).toMatch(/^1\. .+\?$/);
  });

  it('is the same file every time for the same chart', () => {
    expect(textOf(ASSISTANT_INPUT)).toBe(TEXT);
  });

  it('localises what the person reads and keeps the facts in English', () => {
    const spanish = textOf({ ...ASSISTANT_INPUT, t: i18next.getFixedT('es', 'report') });
    expect(spanish).toContain('Preguntas para empezar');
    expect(spanish).toContain('- moon: Leo 23.78° (3rd house)');
  });
});

describe('the instructions to the assistant', () => {
  const rules = (input: AssistantFileInput): string =>
    oneLine(buildAssistantFile(input).sections[1]!.lines.join('\n'));
  const RULES = rules(ASSISTANT_INPUT);

  it.each([
    ['grounding', GROUNDING_RULE],
    ['reflection', REFLECTION_RULE],
    ['output discipline', OUTPUT_DISCIPLINE_RULES],
    ['plain language', LAYMAN_CHAT_REGISTER],
  ])('reuses the %s rule the app gives its own AI, word for word', (_, rule) => {
    expect(RULES).toContain(oneLine(rule));
  });

  it.each([
    ['only this file', /only the facts in this file/i],
    ['no recalculating', /do not recalculate/i],
    ['name the fact', /name the fact it rests on/i],
    ['say when silent', /does not answer my question, say so/i],
    ['no professional advice', /no medical, legal or financial advice/i],
    ['no death', /nothing about death/i],
    ['no remedies', /do not suggest remedies, gemstones, rituals or paid services/i],
    ['difficult yogas', /difficult yogas honestly and calmly, always together with what cancels or softens them, and never as a certain outcome/i],
    ['language', /answer in the language I write in/i],
  ])('covers %s', (_, rule) => expect(RULES).toMatch(rule));

  it('asks the assistant not to work out withheld birth details', () => {
    expect(RULES).toContain(oneLine(PRIVACY_RULE));
    expect(RULES).toMatch(/do not work them out/i);
  });

  it('drops that request once the person has added the details', () => {
    const shared = rules({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS });
    expect(shared).not.toContain(oneLine(PRIVACY_RULE));
    expect(shared).not.toMatch(/do not work them out/i);
  });
});

describe('the facts', () => {
  it('states the method and what "now" means', () => {
    expect(TEXT).toContain('Zodiac: sidereal, Lahiri ayanamsa');
    expect(TEXT).toContain('House system: whole sign');
    expect(TEXT).toContain('Lunar nodes (rahu and ketu): mean');
    expect(TEXT).toContain('Engine: AlmaMesh 0.1.0, ephemeris de421.bsp');
    expect(TEXT).toContain('As-of date: 2026-06-09');
  });

  it('says so when an old chart carries no engine record', () => {
    const { snapshot: _snapshot, ...old } = ASSISTANT_CHART;
    expect(textOf({ ...ASSISTANT_INPUT, chart: old })).toContain('Engine: AlmaMesh, version not recorded');
  });

  it.each([
    [{ confidence: 'exact', rectified: false }, 'Birth time: given as exact'],
    [{ confidence: 'approximate', rectified: false }, 'Birth time: given as right to within about 15 minutes'],
    [{ confidence: 'rough', rectified: false }, 'Birth time: given as right to within about 60 minutes'],
    [{ confidence: 'unknown', rectified: false }, 'Birth time: not known, so the ascendant and every house number are uncertain'],
    [{ rectified: false }, 'Birth time: no accuracy recorded'],
    [{ confidence: 'exact', rectified: true }, 'The birth time was adjusted in AlmaMesh to fit dated life events'],
  ])('reports how sure the birth time is: %j', (birthTime, expected) => {
    expect(textOf({ ...ASSISTANT_INPUT, birthTime })).toContain(expected);
  });

  it('gives the ascendant its degree and nakshatra, and warns near a sign edge', () => {
    expect(TEXT).toContain('Ascendant: Gemini 28.82°, nakshatra Punarvasu pada 3 (lord jupiter)');
    expect(TEXT).toMatch(/1\.2° from Cancer.+could change the ascendant to Cancer and every house number/);
  });

  it('gives no such warning in the middle of a sign', () => {
    const lagna = { ...ASSISTANT_CHART.lagna, sign_degrees: 15, lagna_cusp_distance_deg: 15, is_near_cusp: false };
    expect(textOf({ ...ASSISTANT_INPUT, chart: { ...ASSISTANT_CHART, lagna } })).not.toContain('sign edge');
  });

  it('lists every planet with its degree, house and nakshatra', () => {
    const planets = Object.values(ASSISTANT_CHART.planets);
    expect(planets).toHaveLength(9);
    for (const planet of planets) {
      expect(TEXT).toContain(`- ${planet.name}: ${planet.sign} ${planet.sign_degrees.toFixed(2)}°`);
      expect(TEXT).toContain(`nakshatra ${planet.nakshatra} pada ${planet.nakshatra_pada}`);
    }
  });

  it('lists all twelve houses with lord, lord house and occupants', () => {
    expect(TEXT).toContain('- House 1: Gemini, lord mercury (in house 7), planets: jupiter');
    expect(TEXT).toContain('- House 4: Virgo, lord mercury (in house 7), planets: none');
    expect(TEXT).toContain('- House 8: Capricorn, lord saturn (in house 7), planets: rahu, sun, venus');
    expect(TEXT.match(/^- House \d+:/gm)).toHaveLength(12);
  });

  it('dates the current and coming major periods, and every sub-period of the current one', () => {
    expect(TEXT).toContain('- rahu: 2017-05 -> 2035-05, current');
    expect(TEXT).toContain('- jupiter: 2035-05 -> 2051-05, future');
    expect(TEXT).toContain('- venus: past');
    expect(TEXT).toContain('Sub-periods (antardasha) of the rahu major period: rahu 2017-05 -> 2020-01;');
    expect(TEXT).toContain('mercury 2025-04 -> 2027-11;');
  });

  it('gives each period its dates only, with no second, rounded count of the years left', () => {
    expect(TEXT).not.toMatch(/years remaining|starts in \d+ years/);
  });

  it('covers the current sky, strengths and life areas', () => {
    expect(TEXT).toContain('Current transits (Gochara):');
    expect(TEXT).toMatch(/^- Shadbala: jupiter 9\.78 rupas \(required 6\.5, meets minimum\)/m);
    expect(TEXT).toMatch(/^- career — strength band: /m);
  });

  it('lets the assistant use every date in the file', () => {
    expect(TEXT).toContain('You may quote any date in this file.');
    expect(TEXT).not.toContain('ONLY dates you may cite');
    expect(TEXT).not.toContain('ENGINE TIMING CONTEXT');
  });

  it('shows no raw engine figure or key', () => {
    expect(TEXT).not.toMatch(/\d\.\d{3}/);
    expect(TEXT).not.toMatch(/\b(?:dasha|ingress|natal|sade_sati|sign|station|transit)[._][a-z]/);
  });

  it('lists the other divisional charts and the bindus of all twelve signs', () => {
    expect(TEXT.match(/^- D\d+: lagna /gm)).toHaveLength(14);
    expect(TEXT).toMatch(/^- D10: lagna \w+; .*sun \w+/m);
    expect(TEXT).toContain('Aries 35');
    expect(TEXT).toContain('Pisces 27');
  });

  it('names what is missing when the sky and strength facts were not calculated', () => {
    const {
      transit_context: _t,
      varga_context_full: _v,
      strength_context: _s,
      domains_context: _d,
      period_reading: _p,
      ...natal
    } = ASSISTANT_CHART;
    const text = textOf({ ...ASSISTANT_INPUT, chart: natal });
    expect(text).toContain('Not in this file: current transits, strength figures, divisional charts other than D9');
    expect(text).toContain('- moon: Leo 23.78°');
    expect(text).not.toContain('Divisional charts\n');
    expect(TEXT).not.toContain('Not in this file');
  });

  it(`lists all ${MANY_YOGAS} yogas of a busy chart with grade and cause`, () => {
    const chart = chartWithManyYogas();
    const text = textOf({ ...ASSISTANT_INPUT, chart });
    for (const yoga of chart.yogas) {
      const line = text.split('\n').find((candidate) => candidate.startsWith(`- ${yoga.display_name} [`));
      expect(line).toContain(`[${yoga.grade}]`);
      for (const rule of yoga.formation_rules) expect(line).toContain(rule.description);
    }
    expect(text.match(/^- Yoga \d+:/gm)).toHaveLength(40);
  });

  it('stays small enough to leave room for a conversation', () => {
    // Claude, ChatGPT and Gemini all accept far more; this keeps growth honest.
    const MAX_TOKENS_WITH_MANY_YOGAS = 10_000;
    const tokens = estimateTokens(textOf({ ...ASSISTANT_INPUT, chart: chartWithManyYogas() }));
    expect(tokens).toBeLessThan(MAX_TOKENS_WITH_MANY_YOGAS);
  });
});

describe('what the default file leaves out', () => {
  const snapshot = ASSISTANT_CHART.snapshot!;
  const IDENTIFIERS: readonly string[] = [
    ...Object.values(BIRTH_DETAILS),
    '1990',
    'January',
    '12:00',
    '5:30',
    '28.6',
    '77.2',
    snapshot.birth_utc,
    snapshot.snapshot_id,
    ASSISTANT_CHART.ayanamsa_value.toFixed(2),
    ASSISTANT_CHART.strength_context!.sunrise_utc_iso.slice(0, 16),
  ];

  it.each(IDENTIFIERS)('never contains %s', (identifier) => expect(TEXT).not.toContain(identifier));

  it('hides the birth month even while the first major period is still running', () => {
    const { dashas } = ASSISTANT_CHART;
    const first = dashas.maha_dasha_sequence[0]!;
    const chart = { ...ASSISTANT_CHART, dashas: { ...dashas, current_maha: first } };
    const text = textOf({
      ...ASSISTANT_INPUT,
      chart,
      asOf: { basis: 'chart', instant: new Date('1991-06-01T00:00:00Z') },
    });
    expect(text).not.toContain('1990');
    expect(text).toMatch(/- venus: birth -> \d{4}-\d{2}, current/);
  });

  it('adds the details, and says so, only when the person ticked the box', () => {
    const shared = textOf({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS });
    expect(shared).toContain('Name: Reference Native');
    expect(shared).toContain('Birth date: 1990-01-15');
    expect(shared).toContain('Birth time: 17:30');
    expect(shared).toContain('Time zone: Asia/Kolkata');
    expect(shared).toContain('Birth place: Delhi, India');
    expect(shared).toContain('because you chose to add them');
    expect(TEXT).toContain('can still reveal when you were born');
  });

  it('leaves out the line for a detail the chart never recorded', () => {
    expect(textOf({ ...ASSISTANT_INPUT, birthDetails: { ...BIRTH_DETAILS, name: '' } })).not.toContain('Name:');
  });
});
