import type { DashaPeriod, SiderealChart } from '@almamesh/browser/types';
import { monthOf } from '@almamesh/llm';
import i18next from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatPredictiveDate } from '../../../lib/predictive';
import {
  ASSISTANT_CHART,
  ASSISTANT_INPUT,
  BIRTH_DETAILS,
  MANY_YOGAS,
  NATAL_CHART,
  assistantFileText,
  chartWithManyYogas,
} from '../../../test/assistantFixtures';
import { buildAssistantFile, type AssistantFileInput } from '../assistantFile';

const textOf = (input: AssistantFileInput): string => assistantFileText(buildAssistantFile(input));
const TEXT = textOf(ASSISTANT_INPUT);

/** The same chart with every instant in the first hours of its month, when Los Angeles is still in the month before. */
function onTheFirstOfTheMonth(chart: SiderealChart): SiderealChart {
  const moved = JSON.stringify(chart).replace(/"(\d{4}-\d{2})-\d{2}T[^"]+"/g, '"$1-01T03:00:00+00:00"');
  return JSON.parse(moved) as SiderealChart;
}

/** The month a person reads when a screen shows this date. */
const monthOnScreen = (iso: string): string =>
  new Date(`${formatPredictiveDate(iso)} UTC`).toISOString().slice(0, 'YYYY-MM'.length);

describe('buildAssistantFile', () => {
  it('puts what the person needs first, then the rules and the facts', () => {
    expect(buildAssistantFile(ASSISTANT_INPUT).sections.map((section) => section.heading)).toEqual([
      'For you',
      'Questions to start with',
      'Instructions for the assistant',
      'How this chart was calculated',
      'Ascendant',
      'Planets and Navamsa',
      'Yogas',
      'Houses',
      'Periods',
      'Divisional charts',
      'Strength by sign',
      'Current sky, strengths and life areas',
    ]);
  });

  it('opens with whose chart this is, by its signs and never by a name, and how old it is', () => {
    const [forYou] = buildAssistantFile(ASSISTANT_INPUT).sections;
    expect(forYou!.lines[0]).toBe('This chart: Gemini rising, Moon in Leo, as of 2026-06-09.');
  });

  it('tells the person that aspects are not in the file', () => {
    const [forYou] = buildAssistantFile(ASSISTANT_INPUT).sections;
    expect(forYou!.lines.at(-1)).toBe('The file does not list aspects (which planets look at each other).');
  });

  it('has five short paragraphs for the person and five questions', () => {
    const [forYou, questions] = buildAssistantFile(ASSISTANT_INPUT).sections;
    expect(forYou!.lines).toHaveLength(5);
    expect(questions!.lines).toHaveLength(5);
    expect(questions!.lines[0]).toMatch(/^1\. .+\?$/);
  });

  it('is named by its signs and day, so that two people can tell their files apart, and never by a person', () => {
    expect(buildAssistantFile(ASSISTANT_INPUT).baseName).toBe('almamesh-for-ai-gemini-rising-leo-moon-2026-06-09');
  });

  it('has another name when the birth details are in it, so that nobody uploads that one by mistake', () => {
    const named = { ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS };
    expect(buildAssistantFile(named).baseName).toBe(
      'almamesh-for-ai-gemini-rising-leo-moon-2026-06-09-with-birth-details',
    );
  });

  it('claims no rising sign in the name of a chart without a birth time', () => {
    const { baseName } = buildAssistantFile({ ...ASSISTANT_INPUT, birthTime: 'unknown' });
    expect(baseName).toBe('almamesh-for-ai-leo-moon-2026-06-09');
  });

  it('is the same file every time for the same chart', () => {
    expect(textOf(ASSISTANT_INPUT)).toBe(TEXT);
  });

  it('localises what the person reads and keeps the facts in English', () => {
    const spanish = textOf({ ...ASSISTANT_INPUT, t: i18next.getFixedT('es', 'report') });
    expect(spanish).toContain('Preguntas para empezar');
    expect(spanish).toContain('Esta carta: ascendente Géminis, Luna en Leo, a fecha de 2026-06-09.');
    expect(spanish).toContain('- moon: Leo 23.78° (3rd house)');
  });
});

describe('the facts', () => {
  afterEach(() => void vi.unstubAllEnvs());

  it('states the method and what "now" means', () => {
    expect(TEXT).toContain('Zodiac: sidereal, Lahiri ayanamsa');
    expect(TEXT).toContain('House system: whole sign');
    expect(TEXT).toContain('Lunar nodes (rahu and ketu): mean');
    expect(TEXT).toContain('Engine: AlmaMesh 0.1.0, ephemeris de421.bsp');
    expect(TEXT).toContain('Dasha-year convention: julian_365_25');
    expect(TEXT).toContain('As-of date: 2026-06-09');
  });

  it('says so when an old chart carries no engine record', () => {
    const { snapshot: _snapshot, ...old } = ASSISTANT_CHART;
    expect(textOf({ ...ASSISTANT_INPUT, chart: old })).toContain('Engine: AlmaMesh, version not recorded');
  });

  it.each([
    ['exact', 'Birth time: given as exact'],
    [
      'approximate',
      'Birth time: given as right to within 15 minutes, so a period date can be up to 3 months off',
    ],
    [
      'rough',
      'Birth time: given as right to within 1 hour, so a period date can be up to a year off and the ascendant can be in another sign',
    ],
    [
      'unknown',
      'Birth time: not known. The chart uses a stand-in, 12:00 noon unless another time was set by hand, so the ascendant, the houses and the position of the Moon may be wrong, and every period can begin years earlier or later than the date given here.',
    ],
    ['unrecorded', 'Birth time: no accuracy recorded'],
    [
      'fitted',
      'Birth time: chosen in AlmaMesh as the best fit to dated life events. Treat the ascendant, the houses and the period dates as a best fit too.',
    ],
    [
      'changed',
      'Birth time: changed by hand after it was first entered. How exact the new time is was not recorded, so treat the ascendant, the houses and the period dates as uncertain.',
    ],
  ] as const)('reports how sure the birth time is, and what that means for the dates: %s', (birthTime, expected) => {
    expect(textOf({ ...ASSISTANT_INPUT, birthTime }).split('\n')).toContain(expected);
  });

  it('tells the person too that a chart without a birth time is uncertain, and claims no rising sign for it', () => {
    const [forYou] = buildAssistantFile({ ...ASSISTANT_INPUT, birthTime: 'unknown' }).sections;
    expect(forYou!.lines[0]).toBe(
      "This chart: Moon in Leo, as of 2026-06-09. The birth time is not known, so the rising sign, the houses, the Moon's position and all period dates are uncertain. A period can begin years earlier or later.",
    );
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
    expect(TEXT).toContain(
      '- venus: Capricorn 6.97° (8th house), retrograde, combust — nakshatra Uttara Ashadha pada 4 (lord sun)\n',
    );
    expect(TEXT).toContain('- mars: Scorpio 26.19° (6th house), own — nakshatra Jyeshtha pada 3 (lord mercury)\n');
  });

  it('lists all twelve houses with lord, lord house and occupants', () => {
    expect(TEXT).toContain('- House 1: Gemini, lord mercury (in house 7), planets: jupiter');
    expect(TEXT).toContain('- House 4: Virgo, lord mercury (in house 7), planets: none');
    expect(TEXT).toContain('- House 8: Capricorn, lord saturn (in house 7), planets: rahu, sun, venus');
    expect(TEXT.match(/^- House \d+:/gm)).toHaveLength(12);
  });

  it('says each fact in one place: the ascendant, who rules a house, and when a period runs', () => {
    expect(TEXT.match(/^Ascendant\b.*: Gemini/gm)).toHaveLength(1);
    expect(TEXT).not.toContain('House lordships');
    const spans = TEXT.match(/\d{4}-\d{2} -> \d{4}-\d{2}/g)!;
    expect(spans.length).toBeGreaterThan(20);
    expect(new Set(spans).size).toBe(spans.length);
    expect(TEXT).not.toContain('months remaining');
  });

  it('dates the current and coming major periods', () => {
    expect(TEXT).toContain('- rahu: 2017-05 -> 2035-05, current.');
    expect(TEXT).toContain('- jupiter: 2035-05 -> 2051-05, future.');
    expect(TEXT).toContain('- venus: past.');
  });

  it('dates every sub-period of the current major period, and every part of that sub-period, and marks the current ones', () => {
    const { maha_dasha_sequence: majorPeriods, pratyantar_sequence: parts } = ASSISTANT_CHART.dashas;
    const listed = (rows: readonly DashaPeriod[], current: string): string =>
      rows
        .map(({ lord, start_date: start, end_date: end }) => `${lord} ${monthOf(start)} -> ${monthOf(end)}${lord === current ? ' (current)' : ''}`)
        .join('; ');
    const subPeriods = majorPeriods.find(({ lord }) => lord === 'rahu')!.antar_sequence!;
    expect([subPeriods, parts]).toEqual([expect.objectContaining({ length: 9 }), expect.objectContaining({ length: 9 })]);
    const lines = TEXT.split('\n');
    expect(lines).toContain(`Sub-periods (antardasha) of the rahu major period: ${listed(subPeriods, 'mercury')}`);
    expect(lines).toContain(`Sub-sub-periods (pratyantardasha) of the mercury sub-period: ${listed(parts!, 'moon')}`);
    expect(TEXT).toContain('mercury 2025-04 -> 2027-11 (current); ');
  });

  it('still names the current ones when an old chart has no dates for them', () => {
    const { maha_dasha_sequence: rows, pratyantar_sequence: _parts, ...current } = ASSISTANT_CHART.dashas;
    const undated = rows.map(({ antar_sequence: _subPeriods, ...row }) => row);
    const text = textOf({ ...ASSISTANT_INPUT, chart: { ...ASSISTANT_CHART, dashas: { ...current, maha_dasha_sequence: undated } } });
    expect(text.split('\n')).toContain('Sub-periods (antardasha) of the rahu major period: mercury (current)');
    expect(text.split('\n')).toContain('Sub-sub-periods (pratyantardasha) of the mercury sub-period: moon (current)');
  });

  it('says that past periods have no dates, and does not claim that this hides the birth date', () => {
    expect(TEXT).toContain('Dates are left out for the past ones.');
    expect(TEXT).not.toContain('give away');
  });

  it("dates the past periods as well once the person has added the birth date itself", () => {
    const text = textOf({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS });
    expect(text).toContain('- venus: 1990-01 -> 1994-05, past.');
    expect(text).toContain('- rahu: 2017-05 -> 2035-05, current.');
    expect(text).not.toContain('Dates are left out');
  });

  it.each(['America/Los_Angeles', 'UTC', 'Asia/Kolkata'])('puts every date in the month the screens show in %s', (timeZone) => {
    vi.stubEnv('TZ', timeZone);
    const chart = onTheFirstOfTheMonth(ASSISTANT_CHART);
    const text = textOf({ ...ASSISTANT_INPUT, chart, birthDetails: BIRTH_DETAILS });
    const { maha_dasha_sequence: majorPeriods } = chart.dashas;
    for (const { lord, start_date: start, end_date: end, antar_sequence: subPeriods } of majorPeriods) {
      expect(text).toContain(`- ${lord}: ${monthOnScreen(start)} -> ${monthOnScreen(end)}, `);
      if (lord !== 'rahu') continue;
      for (const sub of subPeriods!) {
        expect(text).toContain(`${sub.lord} ${monthOnScreen(sub.start_date)} -> ${monthOnScreen(sub.end_date)}`);
      }
    }
    const { events } = chart.transit_context!.timeline;
    expect(text.match(/^- \d{4}-\d{2}(?=: )/gm)).toEqual(events.map(({ date }) => `- ${monthOnScreen(date)}`));
    const careerChanges = chart.domains_context!.forecasts.career!.upcoming_windows;
    expect(text).toContain(`listed above: ${careerChanges.map(({ date, trigger }) => `${monthOnScreen(date)} ${trigger}`).join('; ')}\n`);
  });

  it.each([undefined, BIRTH_DETAILS])('says nothing about periods when a very old chart has none (birth details: %o)', (birthDetails) => {
    const chart = { ...ASSISTANT_CHART, dashas: undefined } as unknown as SiderealChart;
    const headings = buildAssistantFile({ ...ASSISTANT_INPUT, chart, birthDetails }).sections.map(({ heading }) => heading);
    expect(headings).toContain('Houses');
    expect(headings).not.toContain('Periods');
  });

  it("gives every major period the themes of its planet, in the app's own words", () => {
    expect(TEXT).toContain(
      '- rahu: 2017-05 -> 2035-05, current. Themes: ambitious reach, unconventional paths, and rapid change',
    );
    expect(TEXT).toContain('- venus: past. Themes: relationships, creative work, comfort, and shared harmony');
    expect(TEXT.match(/^- \w+: .*\b(?:past|current|future)\. Themes: \w.+$/gm)).toHaveLength(9);
    expect(TEXT).toContain('A planet has the same themes when it rules a sub-period.');
  });

  it('gives each period its dates only, with no second, rounded count of the time left', () => {
    expect(TEXT).not.toMatch(/(?:years|months) remaining|starts in \d+ years/);
  });

  it('covers the current sky, strengths and life areas', () => {
    expect(TEXT).toContain('Current transits (Gochara):');
    expect(TEXT).toMatch(/^- Shadbala: jupiter 9\.78 rupas \(required 6\.5, meets minimum\)/m);
    expect(TEXT).toMatch(/^- career — strength band: /m);
  });

  it('leaves Vimshopaka out, because the engine still gives an exalted planet 0', () => {
    expect(ASSISTANT_CHART.varga_context_full!.vimshopaka).toHaveLength(9);
    expect(TEXT).not.toMatch(/vimshopaka/i);
  });

  it('explains the figure that is easy to misread', () => {
    expect(TEXT).toContain(
      'The bindus of a life area are added up over all its houses. Compare the strength bands of two life areas, not their bindus.',
    );
  });

  it('tells each dated change once, and names only its month and planet under a life area', () => {
    const events = TEXT.match(/^- \d{4}-\d{2}: .+$/gm)!;
    expect(events.length).toBeGreaterThan(0);
    expect(new Set(events).size).toBe(events.length);
    expect(TEXT).toContain('  dated changes, listed above: 2026-10 jupiter; 2027-01 jupiter; 2027-06 saturn');
    expect(TEXT).not.toMatch(/^ {2}- \d{4}-\d{2}:/m);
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

  it('lists the other divisional charts with every sign as the engine gives it', () => {
    const others = Object.values(ASSISTANT_CHART.varga_context_full!.charts).filter(({ chart }) => !['D1', 'D9'].includes(chart));
    expect(others).toHaveLength(14);
    for (const { chart, lagna_sign: lagna, placements } of others) {
      const signs = Object.values(placements).map(({ graha, sign }) => `${graha} ${sign}`);
      expect(signs).toHaveLength(9);
      expect(TEXT).toContain(`- ${chart}: lagna ${lagna}; ${signs.join('; ')}\n`);
    }
  });

  it('gives the bindus of all twelve signs', () => {
    const bindus = Object.entries(ASSISTANT_CHART.strength_context!.ashtakavarga.sarva.bindus);
    expect(bindus).toHaveLength(12);
    expect(TEXT).toContain(`Sarvashtakavarga bindus: ${bindus.map(([sign, count]) => `${sign} ${count}`).join(', ')}\n`);
  });

  it('names what is missing when the sky and strength facts were not calculated', () => {
    const text = textOf({ ...ASSISTANT_INPUT, chart: NATAL_CHART });
    expect(text).toContain('Not in this file: current transits, strength figures, divisional charts other than D9');
    expect(text).toContain('- moon: Leo 23.78°');
    expect(text).not.toContain('Divisional charts\n');
    expect(text).not.toMatch(/bindus/);
    expect(TEXT).not.toContain('Not in this file: current transits');
  });

  it('tells the person, in their own language, when those facts are missing', () => {
    const t = i18next.getFixedT('es', 'report');
    const [forYou] = buildAssistantFile({ ...ASSISTANT_INPUT, chart: NATAL_CHART, t }).sections;
    expect(forYou!.lines).toContain(t('assistant_file.missing_sky'));
    expect(buildAssistantFile({ ...ASSISTANT_INPUT, t }).sections[0]!.lines).not.toContain(t('assistant_file.missing_sky'));
  });

  it('tells the assistant that aspects are not in the file', () => {
    expect(TEXT).toContain('Not in this file: aspects (drishti) between the planets of the birth chart.');
  });

  it('tells each yoga on one line: its short name, its grade, its planets and why it is there, once', () => {
    expect(TEXT).toContain(
      '- Kemadruma Yoga [moderate] (planets: moon): No planet (other than the Sun) in the 2nd or 12th from the Moon\n',
    );
    for (const { name, grade, formation_rules: reasons } of ASSISTANT_CHART.yogas) {
      expect(TEXT).toContain(`- ${name} [${grade}] (planets: `);
      for (const { description } of reasons) expect(TEXT.split(description), description).toHaveLength(2);
    }
  });

  it('gives every reason of a yoga that has more than one', () => {
    const [yoga] = ASSISTANT_CHART.yogas;
    const reasons = ['First reason.', 'Second reason'].map((description) => ({ ...yoga!.formation_rules[0]!, description }));
    const text = textOf({ ...ASSISTANT_INPUT, chart: { ...ASSISTANT_CHART, yogas: [{ ...yoga!, formation_rules: reasons }] } });
    expect(text).toMatch(/^- .+\): First reason; Second reason$/m);
  });

  it.each([
    [chartWithManyYogas(), MANY_YOGAS],
    [{ ...ASSISTANT_CHART, yogas: [] }, 0],
  ])('says how many yogas there are, so that none is missed: %#', (chart, count) => {
    const text = textOf({ ...ASSISTANT_INPUT, chart });
    expect(text).toContain(`Yogas found in this chart: ${count}`);
    expect(text.match(/^- .+ \[(?:strong|moderate|weak)\]/gm) ?? []).toHaveLength(count);
  });

  it('stays small enough to leave room for a conversation', () => {
    // Claude counted 10,940 tokens in this file when it had 23,171 characters, so the limit is about 12,000 tokens.
    const MAX_CHARACTERS_WITH_MANY_YOGAS = 25_000;
    expect(textOf({ ...ASSISTANT_INPUT, chart: chartWithManyYogas() }).length).toBeLessThan(MAX_CHARACTERS_WITH_MANY_YOGAS);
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
    const [born, mercury] = first.antar_sequence!;
    const parts = [{ ...born!, lord: 'jupiter' }, { ...mercury!, lord: 'saturn' }];
    const chart = {
      ...ASSISTANT_CHART,
      dashas: { ...dashas, current_maha: first, current_antar: mercury!, pratyantar_sequence: parts, current_pratyantar: parts[1]! },
    };
    const text = textOf({ ...ASSISTANT_INPUT, chart, asOf: { basis: 'chart', instant: new Date('1991-06-01T12:00:00Z') } });
    expect(text).toContain('- venus: birth -> 1994-05, current');
    expect(text).toContain('Sub-periods (antardasha) of the venus major period: mercury 1990-05 -> 1993-03 (current); ketu 1993-03 -> 1994-05\n');
    expect(text).toContain('Sub-sub-periods (pratyantardasha) of the mercury sub-period: saturn 1990-05 -> 1993-03 (current)\n');
  });

  it('adds the details, and says so, only when the person ticked the box', () => {
    const shared = textOf({ ...ASSISTANT_INPUT, birthDetails: BIRTH_DETAILS });
    expect(shared).toContain('Name: Reference Native');
    expect(shared).toContain('Birth date: 1990-01-15');
    expect(shared).toContain('Birth time: 17:30');
    expect(shared).toContain('Time zone: Asia/Kolkata');
    expect(shared).toContain('Birth place: Delhi, India');
    expect(shared).toContain('because you chose to add them');
    expect(TEXT).toContain('anyone who knows astrology can work out when and where you were born');
  });

  it('never gives the stand-in of an unknown birth time as the birth time', () => {
    const birthDetails = { ...BIRTH_DETAILS, time: '12:00' };
    const shared = textOf({ ...ASSISTANT_INPUT, birthTime: 'unknown', birthDetails });
    expect(shared).toContain('Birth time: not known, the chart uses 12:00 as a stand-in');
    expect(shared).not.toContain('Birth time: 12:00');
  });

  it('leaves out the line for a detail the chart never recorded', () => {
    expect(textOf({ ...ASSISTANT_INPUT, birthDetails: { ...BIRTH_DETAILS, name: '' } })).not.toContain('Name:');
  });
});
