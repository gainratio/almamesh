// The bench's sample charts hold what the engine works out, and nothing about a person.
// The check lives here because the bench's own tests are run by hand; these run on every pull request.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import type { SiderealChart } from "@almamesh/browser/types";

const FIXTURES = resolve(import.meta.dirname, "../../bench/fixtures");
const CHART_FILES = readdirSync(FIXTURES).filter((file) => file.endsWith(".json"));

const CHART_FIELDS: readonly (keyof SiderealChart)[] = [
  "ayanamsa_value",
  "dashas",
  "houses",
  "lagna",
  "navamsa",
  "planets",
  "yogas",
];
const LAGNA_FIELDS: readonly (keyof SiderealChart["lagna"])[] = [
  "is_near_cusp",
  "lagna_adjacent_sign",
  "lagna_cusp_distance_deg",
  "longitude",
  "nakshatra",
  "nakshatra_lord",
  "nakshatra_pada",
  "sign",
  "sign_degrees",
  "sign_lord",
];

describe("the bench's sample charts", () => {
  it("are found", () => {
    expect(CHART_FILES).not.toEqual([]);
  });

  it.each(CHART_FILES)("%s holds no name, date or place of birth", (file) => {
    const chart = JSON.parse(readFileSync(resolve(FIXTURES, file), "utf8")) as SiderealChart;
    expect(Object.keys(chart).sort()).toEqual(CHART_FIELDS);
    expect(Object.keys(chart.lagna).sort()).toEqual(LAGNA_FIELDS);
  });
});
