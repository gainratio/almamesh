/**
 * yogaStrength: the points behind a yoga's strength word, shaped for print. The web
 * report and the PDF both read from here, so the two can never drift.
 *
 * This file computes NOTHING. The signed marks, both ends of the scale AND the word
 * itself are produced by the engine (`backend/src/almamesh/yogas/factors.py`) and
 * mirrored verbatim. This module once held its own cut points for the word, next to
 * the engine's different ones, and one report line printed two words that disagreed.
 * So there is no rule here to disagree with.
 */

import type { YogaData } from '@almamesh/browser/types';

/** A whole number with its sign, and a true minus (−): "+2", "−1", "0". */
export function signedMark(n: number): string {
  if (n === 0) return '0';
  return n > 0 ? `+${n}` : `−${-n}`;
}

/** One non-neutral factor in the ledger: the engine's planet + value + signed mark. */
export interface StrengthLedgerEntry {
  readonly planet: string;
  readonly value: string;
  readonly mark: number;
}

export interface YogaStrengthView {
  readonly net: number;
  /**
   * BOTH ends of the scale that `net` is measured against, because the word comes
   * from how far up the whole scale it is: 0 on a scale from −3 to +3 is half way.
   * With one end missing, a reader could not check the word against the points.
   */
  readonly min: number;
  readonly max: number;
  /** The signed factors that actually moved the net (neutral marks dropped). */
  readonly entries: readonly StrengthLedgerEntry[];
}

/** Whether a yoga carries the points. Charts stored by the oldest engines do not. */
export function hasStrength(yoga: YogaData): boolean {
  return typeof yoga.strength_pct === 'number' && yoga.strength_tier === 'structural';
}

/** The total, its scale, and the points it is made of. */
export function yogaStrength(yoga: YogaData): YogaStrengthView {
  const entries = yoga.strength_factors
    .map((factor) => ({ planet: factor.planet, value: factor.value, mark: factor.mark ?? 0 }))
    .filter((entry) => entry.mark !== 0);
  return {
    net: yoga.net_marks ?? 0,
    min: -(yoga.max_unfavorable ?? 0),
    max: yoga.max_favorable ?? 0,
    entries,
  };
}
