import { afterEach, describe, expect, it, vi } from "vitest";

import type { SiderealChart } from "@almamesh/browser/types";

import golden from "../../../../../backend/tests/fixtures/chart_golden_de421.json";
import { dashaBoundaryMonth, periodAnalysisInstant, sanitizeChartForLlm } from "../sanitize";
import { BIRTH_2000_CHART } from "./birth-2000-fixture";
import {
  DOMAINS_CTX_FIXTURE,
  STRENGTH_CTX_FIXTURE,
  TRANSIT_CTX_FIXTURE,
  VARGA_CTX_FULL_FIXTURE,
} from "./predictive-fixture";

// A canonical engine SiderealChart from the committed golden fixture (the exact
// shape the Pyodide worker emits). Picking the first entry keeps the test stable
// regardless of which UTC instants the golden file contains.
const goldenCharts = golden as Record<string, SiderealChart>;
const [firstKey] = Object.keys(goldenCharts);
const realChart: SiderealChart = goldenCharts[firstKey];

// A reference "now" between a maha period's start and end so we can assert the
// "current (...)" relativization branch, independent of wall-clock time.
const NOW = new Date("2030-01-01T00:00:00.000Z");

// Recursively collect every string value in an object tree (for leak scanning).
function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
}

function allStrings(value: unknown): string[] {
  const out: string[] = [];
  collectStrings(value, out);
  return out;
}

// ISO-8601 absolute timestamp (the birth-identifying leak vector): a 4-digit
// year followed by -MM-DDThh. Relativized output ("age 40", "+16 years",
// "current (...)") must never contain this.
const ABSOLUTE_ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

describe("sanitizeChartForLlm — privacy boundary", () => {
  it("never emits an absolute ISO date anywhere in the output", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    const leaks = allStrings(sanitized).filter((s) => ABSOLUTE_ISO.test(s));
    expect(leaks).toEqual([]);
  });

  it("strips chart_id and generated_at / timestamp identifier fields", () => {
    // Simulate an over-broad input that carries correlatable identifiers; the
    // sanitizer must drop them even though SiderealChart does not declare them.
    const withIdentifiers = {
      ...realChart,
      chart_id: "abc123",
      generated_at: "2024-01-01T00:00:00Z",
      calculation_timestamp: "2024-01-01T00:00:00Z",
    } as unknown as SiderealChart;

    const sanitized = sanitizeChartForLlm(withIdentifiers, { basis: "chart", instant: NOW }) as Record<string, unknown>;
    expect(sanitized).not.toHaveProperty("chart_id");
    expect(sanitized).not.toHaveProperty("generated_at");
    expect(sanitized).not.toHaveProperty("calculation_timestamp");

    const serialized = JSON.stringify(sanitized);
    expect(serialized).not.toContain("abc123");
  });

  it("removes start_date / end_date from every dasha period", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    const dashas = sanitized.dashas;
    expect(dashas).toBeDefined();

    for (const period of dashas?.maha_dasha_sequence ?? []) {
      expect(period).not.toHaveProperty("start_date");
      expect(period).not.toHaveProperty("end_date");
    }
    for (const key of ["current_maha", "current_antar", "current_pratyantar"] as const) {
      const period = dashas?.[key];
      if (period) {
        expect(period).not.toHaveProperty("start_date");
        expect(period).not.toHaveProperty("end_date");
      }
    }
  });

  it("relativizes a maha period spanning NOW to a current-status string", () => {
    const chart = {
      ...realChart,
      dashas: {
        current_maha: null,
        current_antar: null,
        current_pratyantar: null,
        maha_dasha_sequence: [
          {
            lord: "jupiter",
            start_date: "2023-04-23T00:00:00Z",
            end_date: "2039-04-23T00:00:00Z",
            duration_years: 16,
          },
        ],
      },
    } as unknown as SiderealChart;

    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    const period = sanitized.dashas?.maha_dasha_sequence?.[0];
    expect(period?.status).toMatch(/current \(\d+ years remaining\)/);
    expect(period?.lord).toBe("jupiter");
  });

  it("relativizes a future maha period to a 'starts in N years' status", () => {
    const chart = {
      ...realChart,
      dashas: {
        current_maha: null,
        current_antar: null,
        current_pratyantar: null,
        maha_dasha_sequence: [
          {
            lord: "saturn",
            start_date: "2040-01-01T00:00:00Z",
            end_date: "2059-01-01T00:00:00Z",
            duration_years: 19,
          },
        ],
      },
    } as unknown as SiderealChart;

    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    const period = sanitized.dashas?.maha_dasha_sequence?.[0];
    expect(period?.status).toMatch(/future \(starts in \d+ years\)/);
  });

  it("marks an already-elapsed maha period as past", () => {
    const chart = {
      ...realChart,
      dashas: {
        current_maha: null,
        current_antar: null,
        current_pratyantar: null,
        maha_dasha_sequence: [
          {
            lord: "ketu",
            start_date: "2000-01-01T00:00:00Z",
            end_date: "2007-01-01T00:00:00Z",
            duration_years: 7,
          },
        ],
      },
    } as unknown as SiderealChart;

    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    expect(sanitized.dashas?.maha_dasha_sequence?.[0]?.status).toBe("past");
  });

  it("converts a current period to months_remaining (no absolute end_date)", () => {
    const chart = {
      ...realChart,
      dashas: {
        current_maha: {
          lord: "jupiter",
          start_date: "2029-01-01T00:00:00Z",
          end_date: "2030-07-01T00:00:00Z",
          duration_years: 16,
        },
        current_antar: null,
        current_pratyantar: null,
        maha_dasha_sequence: [],
      },
    } as unknown as SiderealChart;

    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    const current = sanitized.dashas?.current_maha;
    expect(current?.months_remaining).toBeGreaterThan(0);
    expect(current).not.toHaveProperty("end_date");
  });

  it("preserves the astrological content the interpreter needs", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });

    // Planets: names, signs, houses survive.
    const planets = Object.values(sanitized.planets);
    expect(planets.length).toBeGreaterThan(0);
    for (const planet of planets) {
      expect(typeof planet.sign).toBe("string");
      expect(typeof planet.house).toBe("number");
    }

    // Lagna sign + ayanamsa preserved.
    expect(typeof sanitized.lagna.sign).toBe("string");
    expect(typeof sanitized.ayanamsa_value).toBe("number");

    // Dasha lords preserved (relative timing, identity intact).
    for (const period of sanitized.dashas?.maha_dasha_sequence ?? []) {
      expect(typeof period.lord).toBe("string");
    }
  });

  it("passes the engine-declared dasha-year convention through (no silent convention)", () => {
    // The golden fixture declares its convention; it must survive sanitization.
    expect(realChart.dashas.convention).toBeDefined();
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    expect(sanitized.dashas?.convention).toBe(realChart.dashas.convention);
  });

  it("omits the convention key when an older engine bundle does not declare one", () => {
    const { convention: _convention, ...withoutConvention } = realChart.dashas;
    const chart = { ...realChart, dashas: withoutConvention } as unknown as SiderealChart;
    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    expect(sanitized.dashas).not.toHaveProperty("convention");
  });

  it("passes the D9 navamsa through (signs only — nothing to relativize)", () => {
    expect(realChart.navamsa).not.toBeNull();
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    expect(sanitized.navamsa).toEqual(realChart.navamsa);
  });

  it("omits the navamsa key when the engine emits none", () => {
    const chart = { ...realChart, navamsa: null } as unknown as SiderealChart;
    const sanitized = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    expect(sanitized).not.toHaveProperty("navamsa");
  });

  it("is pure — it does not mutate the input chart", () => {
    const chart = {
      ...realChart,
      dashas: {
        current_maha: {
          lord: "jupiter",
          start_date: "2029-01-01T00:00:00Z",
          end_date: "2030-07-01T00:00:00Z",
          duration_years: 16,
        },
        current_antar: null,
        current_pratyantar: null,
        maha_dasha_sequence: [
          {
            lord: "jupiter",
            start_date: "2023-04-23T00:00:00Z",
            end_date: "2039-04-23T00:00:00Z",
            duration_years: 16,
          },
        ],
      },
    } as unknown as SiderealChart;
    const before = JSON.stringify(chart);

    sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });

    expect(JSON.stringify(chart)).toBe(before);
  });
});

// A chart carrying ALL FOUR optional predictive contexts (the engine emits them
// as additive top-level keys; older bundles omit them entirely).
const predictiveChart = {
  ...realChart,
  transit_context: TRANSIT_CTX_FIXTURE,
  strength_context: STRENGTH_CTX_FIXTURE,
  varga_context_full: VARGA_CTX_FULL_FIXTURE,
  domains_context: DOMAINS_CTX_FIXTURE,
} as unknown as SiderealChart;

// Any day-or-finer absolute date (YYYY-MM-DD…). Month precision (YYYY-MM) is the
// allowed granularity — it matches the existing months_remaining contract.
const DAY_PRECISION = /\d{4}-\d{2}-\d{2}/;

describe("sanitizeChartForLlm — predictive contexts (transits/strength/vargas/domains)", () => {
  it("omits the predictive key entirely when no context is present (graceful absence)", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    expect(sanitized).not.toHaveProperty("predictive");
  });

  it("reduces every predictive date to month precision (no day-level or ISO dates)", () => {
    const sanitized = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW });
    const leaks = allStrings(sanitized.predictive).filter((s) => DAY_PRECISION.test(s));
    expect(leaks).toEqual([]);
    expect(allStrings(sanitized).filter((s) => ABSOLUTE_ISO.test(s))).toEqual([]);
  });

  it("compacts the transit context: sade sati, fusion, gochara, hits, timeline", () => {
    const transits = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive?.transits;
    expect(transits?.sade_sati).toMatchObject({
      is_active: true,
      current_phase: "peak",
      natal_moon_sign: "aquarius",
      until_month: "2033-04",
    });
    expect(transits?.fusion).toMatchObject({
      maha_lord: "saturn",
      antar_lord: "mercury",
      maha_lord_transit_house_from_moon: 8,
      maha_lord_transit_house_from_lagna: 12,
      severity: "challenging",
    });
    expect(transits?.gochara).toContainEqual({
      graha: "saturn",
      sign: "pisces",
      house_from_lagna: 12,
      house_from_moon: 8,
      is_retrograde: true,
    });
    expect(transits?.slow_hits).toContainEqual({
      graha: "jupiter",
      kind: "return",
      natal_point: "jupiter",
      month: "2030-05",
      severity: "supportive",
    });
    expect(transits?.timeline).toContainEqual({
      month: "2030-03",
      kind: "sign_ingress",
      graha: "saturn",
      from_sign: "aquarius",
      to_sign: "pisces",
      station_direction: null,
      station_sign: null,
      severity: "challenging",
      descriptor: "Saturn enters Pisces",
    });
  });

  it("keeps a station's direction and sign, and its date at month precision", () => {
    const [ingress] = TRANSIT_CTX_FIXTURE.timeline.events;
    const station = {
      ...ingress,
      date: "2030-07-26T07:56:00Z",
      kind: "station",
      graha: "saturn",
      from_sign: null,
      to_sign: null,
      station_direction: "retrograde",
      station_sign: "pisces",
      severity: "neutral",
      descriptor: "saturn.station.retrograde",
    } as const;
    const chart = {
      ...predictiveChart,
      transit_context: { ...TRANSIT_CTX_FIXTURE, timeline: { ...TRANSIT_CTX_FIXTURE.timeline, events: [station] } },
    } as unknown as SiderealChart;
    const transits = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW }).predictive?.transits;
    expect(transits?.timeline).toEqual([
      {
        month: "2030-07",
        kind: "station",
        graha: "saturn",
        from_sign: null,
        to_sign: null,
        station_direction: "retrograde",
        station_sign: "pisces",
        severity: "neutral",
        descriptor: "saturn.station.retrograde",
      },
    ]);
    expect(allStrings(transits).filter((s) => DAY_PRECISION.test(s))).toEqual([]);
  });

  it("compacts strength to SAV total + per-planet shadbala figures", () => {
    const strength = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive?.strength;
    expect(strength?.sav_total).toBe(337);
    expect(strength?.shadbala).toContainEqual({
      planet: "saturn",
      total_rupas: 5.21,
      required_rupas: 5,
      meets_minimum: true,
    });
  });

  it("keeps only the engine's varga SUMMARIES (vargottama/shadvarga/vimshopaka)", () => {
    const vargas = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive?.vargas;
    expect(vargas?.vargottama).toContainEqual({ point: "moon", sign: "taurus" });
    expect(vargas?.shadvarga_own_sign?.[0]).toMatchObject({
      graha: "jupiter",
      own_sign_count: 3,
    });
    expect(vargas?.vimshopaka).toContainEqual({
      graha: "jupiter",
      score: 16.5,
      approximated: false,
    });
  });

  it("compacts each life-domain forecast (band, key graha, emphasis, month windows)", () => {
    const domains = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive?.domains;
    const career = domains?.find((d) => d.domain === "career");
    expect(career).toMatchObject({
      band: "strong",
      key_graha: "saturn",
      key_graha_rupas: 5.21,
      key_graha_meets_minimum: true,
      sav_bindus: 28,
      active_dasha_significator: true,
      under_sade_sati: true,
      transit_severity: "neutral",
    });
    expect(career?.windows).toContainEqual({
      month: "2030-03",
      source: "transit",
      kind: "sign_ingress",
      trigger: "saturn",
      severity: "supportive",
      descriptor: "Career window opens as Saturn changes sign",
    });
  });

  it("carries each life area's engine house-lord rows, without the rule text", () => {
    const predictive = sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive;
    expect(predictive?.domain_houses?.career).toEqual([
      { house: 10, sign: "leo", lord: "sun", lord_house: 11, lord_sign: "virgo", lord_dignity: "neutral" },
    ]);
    // The chat timing tool reads `domains`; the new rows must not grow it.
    expect(JSON.stringify(predictive?.domains)).not.toContain("lord_house");
  });

  it("drops the bulky raw context fields (sunrise, bindus tables, full charts)", () => {
    const serialized = JSON.stringify(sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW }).predictive);
    expect(serialized).not.toContain("sunrise_utc_iso");
    expect(serialized).not.toContain("bhinna");
    expect(serialized).not.toContain("transit_ayanamsa");
    expect(serialized).not.toContain("net_weight");
    expect(serialized).not.toContain("window_start");
  });

  it("is pure with predictive contexts — it does not mutate the input chart", () => {
    const before = JSON.stringify(predictiveChart);
    sanitizeChartForLlm(predictiveChart, { basis: "chart", instant: NOW });
    expect(JSON.stringify(predictiveChart)).toBe(before);
  });
});

// The screens print an engine instant as the viewer's own day. The facts print
// its month, so that month is read from the same calendar.
describe("sanitizeChartForLlm — the month of a date", () => {
  afterEach(() => void vi.unstubAllEnvs());

  /** The chart with `date` as the date of every dated fact. */
  function chartDated(date: string): SiderealChart {
    const { transit_context: sky, domains_context: areas } = predictiveChart as Required<SiderealChart>;
    const career = areas!.forecasts.career!;
    const period = { lord: "jupiter", start_date: "2020-01-01T12:00:00Z", end_date: date, duration_years: 16 };
    return {
      ...predictiveChart,
      dashas: {
        ...realChart.dashas,
        current_maha: period,
        maha_dasha_sequence: [{ ...period, antar_sequence: [] }],
      },
      transit_context: {
        ...sky,
        sade_sati: { ...sky!.sade_sati, cycle_end: date },
        slow_hits: [{ ...sky!.slow_hits[0]!, exact: date }],
        timeline: { ...sky!.timeline, events: [{ ...sky!.timeline.events[0]!, date }] },
      },
      domains_context: {
        ...areas,
        forecasts: { career: { ...career, upcoming_windows: [{ ...career.upcoming_windows[0]!, date }] } },
      },
    } as unknown as SiderealChart;
  }

  it.each([
    ["America/Los_Angeles", "2030-04-01T03:00:00Z", "2030-03"],
    ["Asia/Kolkata", "2030-03-31T20:00:00Z", "2030-04"],
    ["UTC", "2030-04-01T03:00:00Z", "2030-04"],
    ["America/Los_Angeles", "2030-04-01", "2030-04"],
  ])("seen from %s, %s is in %s", (zone, date, month) => {
    vi.stubEnv("TZ", zone);
    const { dashas, predictive } = sanitizeChartForLlm(chartDated(date), { basis: "chart", instant: NOW });
    const transits = predictive!.transits!;
    expect({
      period: dashas!.current_maha!.end_month,
      sadeSati: transits.sade_sati.until_month,
      slowHit: transits.slow_hits[0]!.month,
      event: transits.timeline[0]!.month,
      window: predictive!.domains![0]!.windows[0]!.month,
    }).toEqual({ period: month, sadeSati: month, slowHit: month, event: month, window: month });
  });

  it("keeps the birth month out in that calendar too", () => {
    vi.stubEnv("TZ", "Asia/Kolkata");
    const birth = "1990-01-31T22:00:00Z"; // 1 February in Kolkata
    expect(dashaBoundaryMonth("1990-02-10T00:00:00Z", birth)).toBe("birth");
  });

  it.each([
    { basis: "chart", instant: new Date("2027-01-01T20:00:00Z") } as const,
    periodAnalysisInstant("2027-01-01", "2027-01-31"), // UTC midnight: still December in Los Angeles
  ])("counts the months that remain by that calendar, so the number fits the dates beside it ($basis)", (asOf) => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    const { as_of, dashas } = sanitizeChartForLlm(chartDated("2044-10-19T12:00:00Z"), asOf);
    expect(as_of.date).toBe("2027-01-01");
    expect(dashas!.current_maha).toMatchObject({ end_month: "2044-10", months_remaining: 213 });
  });

  it("never counts below zero when a stored period has ended", () => {
    const instant = new Date("2031-01-01T12:00:00Z");
    const { dashas } = sanitizeChartForLlm(chartDated("2030-04-15T00:00:00Z"), { basis: "today", instant });
    expect(dashas!.current_maha!.months_remaining).toBe(0);
  });
});

// Per-planet `houses_ruled` / `is_yogakaraka` / `is_combust` are REQUIRED
// engine fields — pure astrology, nothing identifying — so the allowlist
// rebuild must pass them through verbatim (locks the passthrough contract
// against the real regenerated golden).
describe("sanitizeChartForLlm — per-planet engine lordship fields", () => {
  it("passes houses_ruled / is_yogakaraka / is_combust through verbatim", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    expect(Object.keys(sanitized.planets).length).toBeGreaterThan(0);
    for (const [key, planet] of Object.entries(sanitized.planets)) {
      expect(planet.houses_ruled).toEqual(realChart.planets[key].houses_ruled);
      expect(planet.is_yogakaraka).toBe(realChart.planets[key].is_yogakaraka);
      expect(planet.is_combust).toBe(realChart.planets[key].is_combust);
    }
  });

  it("passes each yoga's qualitative trace (grade + factors + rules) through verbatim", () => {
    const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
    expect(sanitized.yogas).toEqual(realChart.yogas);
    for (const yoga of sanitized.yogas) {
      expect(["strong", "moderate", "weak"]).toContain(yoga.grade);
      expect(yoga.strength_factors.length).toBeGreaterThanOrEqual(1);
      expect(yoga.formation_rules.length).toBeGreaterThanOrEqual(1);
    }
  });
});

// The dasha tree (each maha's antar_sequence + the current antar's
// pratyantar_sequence) crosses the boundary at MONTH precision ("YYYY-MM") —
// the same granularity as the predictive contexts — and ONLY for non-past
// periods, so birth-adjacent calendar dates still never leak.
const MONTH_ONLY = /^\d{4}-\d{2}$/;

describe("sanitizeChartForLlm — dasha tree (antar + pratyantar sequences)", () => {
  // The golden's first chart carries the full tree; NOW (2030-01-01) falls
  // inside its jupiter maha (2023-04 → 2039-04).
  const sanitized = sanitizeChartForLlm(realChart, { basis: "chart", instant: NOW });
  const rows = sanitized.dashas?.maha_dasha_sequence ?? [];

  it("attaches the month window + the dated antar tree to the CURRENT maha row", () => {
    const current = rows.find((r) => r.status.startsWith("current"));
    expect(current?.lord).toBe("jupiter");
    expect(current?.start_month).toBe("2023-04");
    expect(current?.end_month).toBe("2039-04");
    expect(current?.antar_sequence).toHaveLength(9);
    for (const antar of current?.antar_sequence ?? []) {
      expect(antar.start_month).toMatch(MONTH_ONLY);
      expect(antar.end_month).toMatch(MONTH_ONLY);
      expect(antar).not.toHaveProperty("start_date");
      expect(antar).not.toHaveProperty("end_date");
    }
  });

  it("gives FUTURE maha rows their month window but NOT their antar tree", () => {
    const future = rows.filter((r) => r.status.startsWith("future"));
    expect(future.length).toBeGreaterThan(0);
    for (const row of future) {
      expect(row.start_month).toMatch(MONTH_ONLY);
      expect(row.end_month).toMatch(MONTH_ONLY);
      expect(row).not.toHaveProperty("antar_sequence");
    }
  });

  it("keeps PAST maha rows date-free (birth-adjacent dates never leak)", () => {
    const past = rows.filter((r) => r.status === "past");
    expect(past.length).toBeGreaterThan(0);
    for (const row of past) {
      expect(row).not.toHaveProperty("start_month");
      expect(row).not.toHaveProperty("end_month");
      expect(row).not.toHaveProperty("antar_sequence");
    }
  });

  it("dates the current maha/antar/pratyantar legs at month precision", () => {
    for (const key of ["current_maha", "current_antar", "current_pratyantar"] as const) {
      const leg = sanitized.dashas?.[key];
      if (leg) {
        expect(leg.start_month).toMatch(MONTH_ONLY);
        expect(leg.end_month).toMatch(MONTH_ONLY);
      }
    }
    expect(sanitized.dashas?.current_maha?.start_month).toBe("2023-04");
    expect(sanitized.dashas?.current_maha?.end_month).toBe("2039-04");
  });

  it("reduces the pratyantar_sequence to month-precision dated rows", () => {
    expect(realChart.dashas.pratyantar_sequence).toHaveLength(9);
    const pds = sanitized.dashas?.pratyantar_sequence;
    expect(pds).toHaveLength(9);
    for (const pd of pds ?? []) {
      expect(pd.start_month).toMatch(MONTH_ONLY);
      expect(pd.end_month).toMatch(MONTH_ONLY);
      expect(pd).not.toHaveProperty("start_date");
      expect(pd).not.toHaveProperty("end_date");
    }
  });

  it("emits NO new keys for an older bundle without the tree (output unchanged)", () => {
    const { pratyantar_sequence: _pd, ...dashasRest } = realChart.dashas;
    const legacy = {
      ...realChart,
      dashas: {
        ...dashasRest,
        maha_dasha_sequence: realChart.dashas.maha_dasha_sequence.map(
          ({ antar_sequence: _antars, ...row }) => row,
        ),
      },
    } as unknown as SiderealChart;
    const out = sanitizeChartForLlm(legacy, { basis: "chart", instant: NOW });
    expect(out.dashas).not.toHaveProperty("pratyantar_sequence");
    for (const row of out.dashas?.maha_dasha_sequence ?? []) {
      expect(row).not.toHaveProperty("start_month");
      expect(row).not.toHaveProperty("end_month");
      expect(row).not.toHaveProperty("antar_sequence");
    }
    for (const key of ["current_maha", "current_antar", "current_pratyantar"] as const) {
      const leg = out.dashas?.[key];
      if (leg) {
        expect(leg).not.toHaveProperty("start_month");
        expect(leg).not.toHaveProperty("end_month");
      }
    }
  });

  it("folds an engine-emitted null pratyantar_sequence to an absent key", () => {
    const chart = {
      ...realChart,
      dashas: {
        ...realChart.dashas,
        current_antar: null,
        current_pratyantar: null,
        pratyantar_sequence: null,
      },
    } as unknown as SiderealChart;
    const out = sanitizeChartForLlm(chart, { basis: "chart", instant: NOW });
    expect(out.dashas).not.toHaveProperty("pratyantar_sequence");
  });
});

describe("today's egress is not a birth-month oracle", () => {
  // Two births in 2000 with the same dasha tree after the first maha. The first maha
  // and its first antar start at birth, so the engine's balance floats differ.
  function chartBornOn(birth: string, mahaBalance: number, antarBalance: number): SiderealChart {
    const first = {
      lord: "mercury",
      start_date: birth,
      end_date: "2010-09-15T00:00:00Z",
      duration_years: mahaBalance,
    };
    const firstAntar = { lord: "mercury", start_date: birth, end_date: "2001-11-20T00:00:00Z", duration_years: antarBalance };
    const ketuAntar = { lord: "ketu", start_date: "2001-11-20T00:00:00Z", end_date: "2002-07-01T00:00:00Z", duration_years: 0.61 };
    const ketu = { lord: "ketu", start_date: "2010-09-15T00:00:00Z", end_date: "2017-09-15T00:00:00Z", duration_years: 7 };
    return {
      ...BIRTH_2000_CHART,
      dashas: {
        maha_dasha_sequence: [
          { ...first, antar_sequence: [firstAntar, ketuAntar] },
          { ...ketu, antar_sequence: [{ ...ketu }] },
        ],
        current_maha: first,
        current_antar: firstAntar,
        current_pratyantar: null,
        pratyantar_sequence: [{ lord: "mercury", start_date: birth, end_date: "2000-12-01T00:00:00Z", duration_years: 0.2 }],
      },
    } as unknown as SiderealChart;
  }
  const march = chartBornOn("2000-03-15T04:30:00Z", 10.5, 1.68);
  const october = chartBornOn("2000-10-02T09:00:00Z", 9.95, 1.13);

  it.each([
    ["inside the first maha", new Date("2001-06-01T00:00:00Z")],
    ["after it", new Date("2026-03-08T00:00:00Z")],
  ])("gives identical first-maha and first-antar fields for two births in the same year (%s)", (_label, instant) => {
    const a = sanitizeChartForLlm(march, { basis: "today", instant });
    const b = sanitizeChartForLlm(october, { basis: "today", instant });
    expect(a.dashas).toEqual(b.dashas);
    // The balance float is withheld on every row that starts at birth, not rounded.
    expect(a.dashas?.maha_dasha_sequence[0]).not.toHaveProperty("duration_years");
    // Rows that do not start at birth keep their length.
    expect(a.dashas?.maha_dasha_sequence[1]?.duration_years).toBe(7);
  });

  it("never crosses the birth month when the first antar or pratyantar ends in it", () => {
    // Born mid-maha: the first antar (and its first pratyantar) is the tail of a full
    // period, so it can end within days of birth, still inside the birth month.
    const birth = "2000-10-02T09:00:00Z";
    const inBirthMonth = "2000-10-20T00:00:00Z";
    const maha = { lord: "mercury", start_date: birth, end_date: "2010-09-15T00:00:00Z", duration_years: 9.95 };
    const firstAntar = { lord: "saturn", start_date: birth, end_date: inBirthMonth, duration_years: 0.05 };
    const nextAntar = { lord: "mercury", start_date: inBirthMonth, end_date: "2003-03-17T00:00:00Z", duration_years: 2.4 };
    const chart = {
      ...BIRTH_2000_CHART,
      dashas: {
        maha_dasha_sequence: [{ ...maha, antar_sequence: [firstAntar, nextAntar] }],
        current_maha: maha,
        current_antar: firstAntar,
        current_pratyantar: null,
        pratyantar_sequence: [
          { lord: "rahu", start_date: birth, end_date: "2000-10-09T00:00:00Z", duration_years: 0.02 },
          { lord: "jupiter", start_date: "2000-10-09T00:00:00Z", end_date: inBirthMonth, duration_years: 0.03 },
        ],
      },
    } as unknown as SiderealChart;
    const out = sanitizeChartForLlm(chart, { basis: "today", instant: new Date("2000-10-05T00:00:00Z") });
    expect(JSON.stringify(out.dashas)).not.toContain("2000-10");
    expect(out.dashas?.maha_dasha_sequence[0]?.antar_sequence?.[1]?.start_month).toBe("birth");
  });

  it("withholds the length of a second maha that starts in the birth month: its end minus its length is that month", () => {
    const lastDayOfJupiter = { lord: "jupiter", start_date: "2016-01-06T01:56:00Z", end_date: "2016-01-06T04:31:00Z", duration_years: 0.0003 };
    const saturn = { lord: "saturn", start_date: "2016-01-06T04:31:00Z", end_date: "2035-01-05T22:31:00Z", duration_years: 19 };
    const chart = {
      ...BIRTH_2000_CHART,
      dashas: { maha_dasha_sequence: [lastDayOfJupiter, saturn], current_maha: saturn, current_antar: null, current_pratyantar: null },
    } as unknown as SiderealChart;

    const { dashas } = sanitizeChartForLlm(chart, { basis: "today", instant: new Date("2025-01-02T12:00:00Z") });

    expect(dashas?.maha_dasha_sequence[1]).not.toHaveProperty("duration_years");
    expect(dashas?.current_maha).not.toHaveProperty("duration_years");
  });
});
