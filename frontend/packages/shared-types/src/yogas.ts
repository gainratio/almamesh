/**
 * How yogas are labelled and grouped, in one place. The dashboard, the report,
 * the PDF and the facts an AI reads all take their headings and order from here,
 * so a difficult yoga can't be filed under good news in one of them.
 */

/** What the old books say about a yoga. Mirrors `YogaNature` in the engine. */
export type YogaNature = 'supportive' | 'challenging' | 'mixed';

/** Whether the name is in the old books or came later. */
export type YogaTradition = 'classical' | 'modern';

/** `cancels`: the yoga no longer counts. `softens`: it counts for less. */
export type YogaCancellationEffect = 'cancels' | 'softens';

/**
 * Which list of yogas this app's engine knows: `CATALOG_VERSION` in
 * `backend/src/almamesh/yogas/catalog.py`. A saved chart with a lower number, or
 * with none, may be missing yogas, so the app works it out again.
 */
export const YOGA_CATALOG_VERSION = 1;

/** The parts of a yoga that decide its heading. */
export interface GroupableYoga {
  readonly category: string;
  /** Missing on charts saved before yogas had one. */
  readonly nature?: YogaNature;
  readonly cancellations?: readonly { readonly effect: YogaCancellationEffect }[];
}

/** `care`: difficult ones. `shape`: how all seven planets are spread over the chart. */
export type YogaGroup = 'main' | 'care' | 'shape';

const GROUP_ORDER: readonly YogaGroup[] = ['main', 'care', 'shape'];

/** How all seven planets are spread over the chart, which is either there or not. */
function isOverallShape({ category }: GroupableYoga): boolean {
  return category === 'nabhasa';
}

function groupOf(yoga: GroupableYoga): YogaGroup {
  if (isOverallShape(yoga)) return 'shape';
  const { category, nature } = yoga;
  const difficult = nature ? nature === 'challenging' : category === 'dosha';
  return difficult ? 'care' : 'main';
}

/** The yogas under their headings. A group with nothing in it is left out. */
export function groupYogas<Yoga extends GroupableYoga>(
  yogas: readonly Yoga[],
): readonly { readonly group: YogaGroup; readonly yogas: readonly Yoga[] }[] {
  return GROUP_ORDER.map((group) => ({
    group,
    yogas: yogas.filter((yoga) => groupOf(yoga) === group),
  })).filter((section) => section.yogas.length > 0);
}

/** True when something in the chart cancels the yoga outright. */
export function isYogaCancelled({ cancellations }: GroupableYoga): boolean {
  return cancellations?.some(({ effect }) => effect === 'cancels') ?? false;
}

/**
 * True when "strong" or "weak" says something about the yoga. A cancelled one no
 * longer counts, and an overall shape is made by all seven planets at once.
 */
export function showsStrength(yoga: GroupableYoga): boolean {
  return !isOverallShape(yoga) && !isYogaCancelled(yoga);
}

/** The yogas that say something about one planet. The engine's `yogas_of` has the same rule. */
export function yogasOfPlanet<
  Yoga extends GroupableYoga & { readonly planets_involved: readonly string[] },
>(yogas: readonly Yoga[], planet: string): readonly Yoga[] {
  return yogas.filter((yoga) => showsStrength(yoga) && yoga.planets_involved.includes(planet));
}
