/**
 * A chart's yogas as one finished list: grouped, named and explained in the
 * reader's language. The dashboard, the report and the PDF all draw this list, so
 * a yoga can't be a difficult one in one of them and good news in another.
 */

import type { TFunction } from 'i18next';
import type { YogaCancellation, YogaData, YogaFormationRule } from '@almamesh/browser/types';
import {
  groupYogas,
  isYogaCancelled,
  type YogaGroup,
  type YogaNature,
} from '@almamesh/shared-types';
import { yogaClaimId } from './stability';
import { sayActivation } from './yogaActivation';
import { capitalized, planetInSentence, sayFacts } from './yogaFacts';
import { yogaKey, yogaMeaning } from './yogaGlossary';
import { hasStrength, signedMark, yogaStrength, type YogaStrengthView } from './yogaStrength';

/** One labelled line under a yoga's name. */
export interface YogaLine {
  readonly kind:
    | 'meaning'
    | 'reason'
    | 'cancels'
    | 'softens'
    | 'relief'
    | 'timing'
    | 'points'
    | 'source';
  readonly label: string;
  readonly text: string;
}

/** A few words beside a yoga's name. */
export interface YogaBadge {
  readonly kind: 'nature' | 'tradition' | 'cancelled' | 'strength' | 'timing';
  readonly text: string;
}

export interface YogaEntry {
  /** Different for every row, even for two yogas of one name. */
  readonly id: string;
  /** Finds the mark that says whether the yoga depends on the exact birth time. */
  readonly claimId: string;
  readonly name: string;
  /** Missing on charts saved before yogas had one. */
  readonly nature?: YogaNature;
  readonly badges: readonly YogaBadge[];
  readonly lines: readonly YogaLine[];
}

export interface YogaSection {
  readonly group: YogaGroup;
  readonly heading: string;
  readonly intro: string;
  readonly entries: readonly YogaEntry[];
}

export interface YogaList {
  readonly sections: readonly YogaSection[];
  /** Spells out the short names of the books. */
  readonly books: string;
}

/** A reason in the reader's language. Older charts carry only the engine's English. */
function say(given: YogaFormationRule | YogaCancellation, t: TFunction, locale: string): string {
  return given.facts?.length ? sayFacts(given.facts, t, locale) : given.description;
}

const once = (texts: readonly string[], separator: string): string =>
  [...new Set(texts)].join(separator);

type MaybeText = string | false | null | undefined;

/** The texts that there are, in the order given. */
function present<Kind extends string>(
  texts: Readonly<Record<Kind, MaybeText>>,
): readonly { readonly kind: Kind; readonly text: string }[] {
  return (Object.keys(texts) as Kind[]).flatMap((kind) => {
    const text: MaybeText = texts[kind];
    return text ? [{ kind, text }] : [];
  });
}

/** "Jupiter in its own sign (+1), ... Total +3 on a scale from −6 to +5." */
function sayPoints({ entries, net, min, max }: YogaStrengthView, t: TFunction, locale: string): string {
  const marks = entries.map(({ planet, value, mark }) =>
    t('yogas.strength.mark', {
      planet: planetInSentence(planet, t),
      condition: t(`yogas.strength.conditions.${value.split(' ')[0]}`, { defaultValue: value }),
      mark: signedMark(mark),
    }),
  );
  const total = t('yogas.strength.total', {
    net: signedMark(net),
    min: signedMark(min),
    max: signedMark(max),
  });
  if (marks.length === 0) return total;
  return `${capitalized(t('yogas.sentence.one', { only: marks.join(', ') }), locale)} ${total}`;
}

function strengthBadge(yoga: YogaData, t: TFunction): string {
  const grade = t(`yogas.grade.${yoga.grade}`);
  if (!hasStrength(yoga)) return grade;
  return t('yogas.strength.badge', { grade, pct: yogaStrength(yoga).pct });
}

/** A cancelled yoga no longer counts, and the chart's shape is either there or not. */
function hasGrade(yoga: YogaData, group: YogaGroup): boolean {
  return group !== 'shape' && !isYogaCancelled(yoga);
}

function badgesOf(yoga: YogaData, group: YogaGroup, t: TFunction): readonly YogaBadge[] {
  const { nature, tradition, dasha_activation: activation } = yoga;
  const graded = hasGrade(yoga, group);
  return present({
    nature: nature && t(`yogas.nature.${nature}`),
    tradition: tradition === 'modern' && t('yogas.modern'),
    cancelled: isYogaCancelled(yoga) && t('yogas.cancelled'),
    strength: graded && strengthBadge(yoga, t),
    timing: graded && activation && t(`yogas.activation.status.${activation.status}`),
  });
}

/** What would weaken a difficult yoga, when nothing in this chart does. */
function sayRelief(yoga: YogaData, t: TFunction): string {
  if (yoga.nature !== 'challenging' || yoga.cancellations?.length) return '';
  return t(`yogas.relief.${yogaKey(yoga)}`, { defaultValue: t('yogas.relief.none') });
}

function linesOf(
  yoga: YogaData,
  group: YogaGroup,
  t: TFunction,
  locale: string,
): readonly YogaLine[] {
  const { formation_rules: reasons, cancellations = [], dasha_activation: activation } = yoga;
  const graded = hasGrade(yoga, group);
  const weakenedBy = (effect: YogaCancellation['effect']): string =>
    once(
      cancellations.filter((found) => found.effect === effect).map((found) => say(found, t, locale)),
      ' ',
    );
  return present({
    meaning: yogaMeaning(yoga, t),
    reason: once(reasons.map((reason) => say(reason, t, locale)), ' '),
    cancels: weakenedBy('cancels'),
    softens: weakenedBy('softens'),
    relief: sayRelief(yoga, t),
    timing: graded && activation && sayActivation(activation, t),
    points: graded && hasStrength(yoga) && sayPoints(yogaStrength(yoga), t, locale),
    source: once([...reasons, ...cancellations].flatMap(({ source }) => source.split('; ')), '; '),
  }).map((line) => ({ ...line, label: t(`yogas.labels.${line.kind}`) }));
}

/** Everything the app says about a chart's yogas, ready to draw. */
export function buildYogaList(
  yogas: readonly YogaData[],
  t: TFunction,
  locale: string,
): YogaList {
  return {
    sections: groupYogas(yogas).map(({ group, yogas: members }) => ({
      group,
      heading: t(`yogas.groups.${group}.heading`),
      intro: t(`yogas.groups.${group}.intro`),
      entries: members.map((yoga, position) => ({
        id: `${yogaKey(yoga)}-${position}`,
        claimId: yogaClaimId(yoga.name),
        name: yoga.name,
        nature: yoga.nature,
        badges: badgesOf(yoga, group, t),
        lines: linesOf(yoga, group, t, locale),
      })),
    })),
    books: t('yogas.books'),
  };
}
