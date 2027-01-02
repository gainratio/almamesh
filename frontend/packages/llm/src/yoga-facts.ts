// The yogas as an AI reads them: one rule for speaking of them, then each yoga in the
// engine's own words, under the headings of the list on the screen.

import {
  groupYogas,
  isYogaCancelled,
  type YogaCancellationEffect,
  type YogaGroup,
} from "@almamesh/shared-types";

import type { SanitizedYoga } from "./sanitize";

/**
 * It goes wherever yogas go, once, so no reading turns a difficult yoga into good
 * news or a cancelled one into a worry.
 */
export const YOGA_RULE = [
  "Yogas: strong, moderate and weak say how clearly a yoga shows, not how good it is.",
  "Tell a challenging yoga plainly and calmly, with what softens it:",
  "never as good news, as a threat, or as a reason to pay for a remedy.",
  "A cancelled yoga does not count. If you name one, say what cancels it.",
].join(" ");

/** The headings on the screen, so an AI and its reader use the same words. */
export const YOGA_GROUP_HEADINGS: Readonly<Record<YogaGroup, string>> = {
  main: "Supportive and mixed patterns",
  care: "Patterns that ask for care",
  shape: "The overall shape of the chart",
};

const sentence = (text: string): string => (text.endsWith(".") ? text : `${text}.`);

/** " Why: Mars is in its own sign. ...", or nothing when there is nothing to say. */
function labelled(label: string, statements: readonly string[]): string {
  return statements.length > 0 ? ` ${label}: ${statements.map(sentence).join(" ")}` : "";
}

/**
 * "- Ruchaka Yoga [supportive, strong]: Courage, bold action, and leading others.
 *  Why: Mars is in its own sign in the 1st house."
 */
function yogaLine(yoga: SanitizedYoga): string {
  const { name, nature, tradition, grade, effects, formation_rules: reasons, cancellations = [] } = yoga;
  const modern = tradition === "modern" && "modern name";
  const cancelled = isYogaCancelled(yoga) && "cancelled";
  const labels = [nature, modern, cancelled, grade].filter(Boolean).join(", ");
  const weakenedBy = (effect: YogaCancellationEffect): readonly string[] =>
    cancellations.filter((found) => found.effect === effect).map((found) => found.description);
  return [
    `- ${name}${labels && ` [${labels}]`}: ${sentence(effects)}`,
    labelled("Why", reasons.map((reason) => reason.description)),
    labelled("Cancelled", weakenedBy("cancels")),
    labelled("Softened", weakenedBy("softens")),
  ].join("");
}

/** The rule, then the chart's yogas by group. Empty when the chart has none. */
export function yogaBlock(yogas: readonly SanitizedYoga[]): string {
  if (yogas.length === 0) {
    return "";
  }
  const groups = groupYogas(yogas).flatMap(({ group, yogas: members }) => [
    `${YOGA_GROUP_HEADINGS[group]}:`,
    ...members.map(yogaLine),
  ]);
  return [YOGA_RULE, ...groups].join("\n");
}
