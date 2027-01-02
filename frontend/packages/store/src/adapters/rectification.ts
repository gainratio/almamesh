// Pure translation layer for the engine's rectification result
// (`@almamesh/browser` raw snake_case shapes -> `@almamesh/shared-types` UI shapes).
//
// Per the project rule, this RESHAPES AND RENAMES ONLY — no astrology is
// computed in TypeScript. Every number, string, and flag is verbatim; only
// the naming convention changes (snake_case -> camelCase).

import type {
  EventEvidence,
  RectificationCandidate,
  RectificationResult,
} from '@almamesh/shared-types';
import type {
  EventEvidenceRaw,
  RectificationCandidateRaw,
  RectificationInput,
  RectificationResultRaw,
} from '@almamesh/browser/types';

type SentEvents = RectificationInput['events'];

function adaptEvidence(raw: EventEvidenceRaw, sent: SentEvents): EventEvidence {
  return {
    eventIndex: raw.event_index,
    category: raw.category,
    date: raw.date,
    precision: sent[raw.event_index]?.precision,
    signals: raw.signals,
    // NET contribution (Spec 062) — verbatim, and it CAN be negative.
    contribution: raw.contribution,
  };
}

function adaptCandidate(raw: RectificationCandidateRaw, sent: SentEvents): RectificationCandidate {
  return {
    ascendantSign: raw.ascendant_sign,
    representativeTimeLocal: raw.representative_time_local,
    lagnaLongitudeDeg: raw.lagna_longitude_deg,
    lagnaCuspDistanceDeg: raw.lagna_cusp_distance_deg,
    isNearCusp: raw.is_near_cusp,
    fitScore: raw.fit_score,
    // Spec 062 fields; `??` supplies the backend model defaults when an OLDER
    // bundled wheel omits the keys (renaming + defaulting only — no astrology).
    navamsaLagnaSign: raw.navamsa_lagna_sign ?? null,
    positiveTotal: raw.positive_total ?? 0,
    penaltyTotal: raw.penalty_total ?? 0,
    priorBonus: raw.prior_bonus ?? 0,
    misses: raw.misses ?? [],
    supportingEvents: raw.supporting_events.map((evidence) => adaptEvidence(evidence, sent)),
  };
}

/**
 * Reshape the raw snake_case rectification result into the UI-facing camelCase contract.
 * The engine does not repeat how exactly each date is known, so that comes from the events
 * it was sent: `event_index` is an event's place in that list.
 */
export function adaptRectification(
  raw: RectificationResultRaw,
  sent: SentEvents = [],
): RectificationResult {
  return {
    mode: raw.mode,
    candidates: raw.candidates.map((candidate) => adaptCandidate(candidate, sent)),
    margin: raw.margin,
    band: raw.band,
    discriminatingEventCount: raw.discriminating_event_count,
    // Rigor Stage 3 (Tier E) — verbatim when the wheel supplies it (already
    // gated to null below MIN_DISCRIMINATING_EVENTS in the engine). An OLDER
    // wheel omits the key; default to null (a safe under-claim, never invented).
    confidencePct: raw.confidence_pct ?? null,
    recordedTimeSign: raw.recorded_time_sign,
    honestyNoteKey: raw.honesty_note_key,
  };
}
