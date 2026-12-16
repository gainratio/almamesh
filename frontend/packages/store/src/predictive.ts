/**
 * Predictive Store - the LAZY predictive contexts (transits, full vargas,
 * strength, life domains) for the active profile.
 *
 * Architecture (Wave C integration spine):
 * - The natal chart pipeline stays fast and byte-identical; the predictive
 *   superset takes ~35s under Pyodide, so it is computed LAZILY through the
 *   engine's second entrypoint (`computePredictive`) and cached here.
 * - `ensurePredictive(runtime, input)` is IDEMPOTENT per natal input + reference
 *   instant: a repeat call while `ready` or `loading` for the same key is a
 *   no-op. A failed run can always be retried.
 * - The reference instant is EXPLICIT (never a silent now()): callers pin it,
 *   which pins both the "current" dasha and the transit "now".
 * - Raw engine contexts are adapted through the pure `to*Ctx` adapters; this
 *   store holds only UI-shaped data (`@almamesh/shared-types`). No astrology
 *   is computed in TypeScript.
 */

import { create, type StateCreator } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  DomainsCtx,
  StrengthCtx,
  TransitCtx,
  TransitTimelineEventData,
  VargaCtxFull,
} from '@almamesh/shared-types';
import type {
  AyanamsaType,
  LifeDomainsContext,
  PredictiveCallOptions,
  PredictiveContexts,
  PredictiveInput,
  StrengthReceiptsProof,
} from '@almamesh/browser/types';
import {
  toDomainsCtx,
  toStrengthCtx,
  toTransitCtx,
  toVargaCtx,
} from './adapters/predictive';
import { deletionAwareIdbStorage } from './deletionTombstones';
import { whenHydrated, type HydrationOutcome } from './hydrationBarrier';

export type PredictiveStatus = 'idle' | 'loading' | 'ready' | 'error';

type WorkerResultKeys =
  | 'domain_strength_assays'
  | 'domain_strength_receipts'
  | 'strength_signer_public_key';

/** A cached result keeps calculations; its current-boot proof fields may be absent. */
export type CachedPredictiveContexts = Omit<PredictiveContexts, WorkerResultKeys> &
  Partial<Pick<PredictiveContexts, WorkerResultKeys>>;

/**
 * What the store needs from the runtime: the ready engine surface. The
 * `ChartEngine` returned by `AlmaMeshRuntime.bootstrap()` / `.engine()`
 * satisfies this structurally.
 */
export interface PredictiveRuntime {
  /** Signed bundle manifest identity. Missing runtimes never persist period rows. */
  identity?(): string;
  /** `options` only picks the engine memo's retention bound (time-travel periods). */
  computePredictive(input: PredictiveInput, options?: PredictiveCallOptions): Promise<PredictiveContexts>;
  /**
   * Re-mint the current-boot Avow proof over an already-computed domains
   * context, without recomputing. Optional: a runtime without it (or a seal
   * that fails) falls back to the full `computePredictive`.
   */
  sealStrengthReceipts?(domains: LifeDomainsContext): Promise<StrengthReceiptsProof>;
}

/** Birth + instant input for `ensurePredictive`. `referenceInstant` is REQUIRED. */
export interface EnsurePredictiveInput {
  /** Cache identity: the profile this chart belongs to. */
  readonly profileKey: string;
  readonly datetimeUtc: string; // ISO-8601 UTC birth instant
  readonly latitude: number;
  readonly longitude: number;
  /** ISO-8601 — explicit, never wall-clock; pins dasha "current" + transit "now". */
  readonly referenceInstant: string;
  /** The birthplace's civil UTC offset at birth, whole minutes (engine weekday basis). */
  readonly utcOffsetMinutes: number;
  /** The engine timeline's length; omitted means 12. Only a time-travel period sends 24. */
  readonly windowMonths?: 24;
  /** The period reading's inclusive last day; omitted means the reference day (today). */
  readonly readingEnd?: string;
  /** Optional sidereal zero-point convention; omitted means LAHIRI (default). */
  readonly ayanamsaType?: AyanamsaType;
}

/** Optional modifiers for `ensurePredictive` (e.g. refreshing per-boot Avow receipts on export). */
export interface EnsurePredictiveOptions {
  /**
   * When true, restore current-boot Ed25519 proof if it is absent: re-seals the
   * cached `domains_context` cheaply when the runtime supports it, and only
   * falls back to the full `computePredictive` when it does not (or sealing
   * fails).
   */
  readonly requireProof?: boolean;
}

export interface PredictiveStore {
  status: PredictiveStatus;
  error?: string;
  transitCtx?: TransitCtx;
  vargaCtxFull?: VargaCtxFull;
  strengthCtx?: StrengthCtx;
  domainsCtx?: DomainsCtx;
  /**
   * The raw calculation contexts from `computePredictive` (Spec 062, LLM delta
   * 1). Kept alongside the UI reshape so the optional
   * LLM layer can compose `transit_context`/`strength_context`/
   * `varga_context_full`/`domains_context` back onto the chart before the
   * `@almamesh/llm` sanitizer reduces them to month precision. Stays entirely
   * on-device; absent on pre-v2 persisted blobs (features then degrade
   * gracefully to natal-only narration). Same-boot proof is present on a live
   * result but deliberately removed from the persisted cache.
   */
  rawContexts?: CachedPredictiveContexts;
  /** The profile the loaded/loading contexts belong to. */
  profileKey?: string;
  /** Internal idempotency key over profile, natal birth input, and reference instant. */
  requestKey?: string;
  /**
   * Compute (once) the predictive contexts for `input` via the engine.
   * No-op when already `ready` or `loading` for the same profile + reference
   * instant; an `error` state can always be retried.
   */
  ensurePredictive(
    runtime: PredictiveRuntime,
    input: EnsurePredictiveInput,
    options?: EnsurePredictiveOptions,
  ): Promise<void>;
  /** Back to `idle` with no contexts (e.g. on profile deletion). */
  reset(): void;
}

const EMPTY_CONTEXTS = {
  transitCtx: undefined,
  vargaCtxFull: undefined,
  strengthCtx: undefined,
  domainsCtx: undefined,
  rawContexts: undefined,
} as const;

/**
 * Complete identity of one predictive computation.
 *
 * Birth time and coordinates are load-bearing: rectification or a profile edit
 * can change the natal lagna while retaining the same profile and reference
 * day. Omitting them re-serves transit houses rotated from the previous chart.
 * JSON over an ordered tuple is deterministic and avoids delimiter collisions.
 */
export function predictiveRequestKey(input: EnsurePredictiveInput): string {
  const base = [
    input.profileKey,
    input.datetimeUtc,
    input.latitude,
    input.longitude,
    input.referenceInstant,
    input.utcOffsetMinutes,
  ];
  const window = input.windowMonths === undefined ? [] : [input.windowMonths];
  const reading = input.readingEnd === undefined ? [] : [{ readingEnd: input.readingEnd }];
  const ayanamsa =
    input.ayanamsaType === undefined || input.ayanamsaType === 'LAHIRI'
      ? []
      : [{ ayanamsaType: input.ayanamsaType }];
  return JSON.stringify([...base, ...window, ...reading, ...ayanamsa]);
}

// --- Persistence (canonical OPFS SQLite) ------------------------------------
//
// The predictive superset takes ~30s under Pyodide. Without persistence the
// store reset to `idle` on every page reload / PWA relaunch, so the auto-kickoff
// re-ran the whole compute even though the chart + reference day were unchanged
// ("Life Atlas keeps regenerating"). We persist ONLY a completed (`ready`)
// result keyed by the complete natal input + reference instant, so a reload
// with the same chart + day rehydrates to `ready` and `ensurePredictive`
// short-circuits without ever crossing a rectification boundary.

/**
 * Bump when the persisted predictive shape changes; always pair with `migrate`.
 * v1 → v2 (Spec 062, LLM delta 1): added the OPTIONAL `rawContexts` slice.
 * v2 → v3: expired receipts and signer keys that belonged to a prior Worker boot.
 * v3 → v4 (time travel step B): the engine timeline and Life Atlas changed, so
 * every older snapshot is a cache miss and is recomputed (derived data only).
 * v4 → v5: circular-contact selection excludes false oppositions; recompute
 * older slow-hit results without changing profiles, charts or life events.
 * v5 → v6 (2026-10-14): the engine added `period_reading`. A v5 snapshot lacks
 * it, and today's request key (no readingEnd) is unchanged, so without the bump
 * it short-circuits the recompute and today's chat reading is unavailable.
 * v6 → v7 (2026-11-25): Dasha × Transit Fusion added `pratyantar_lord` + sub-lord
 * transit houses from Moon, and `slow_hits` gained chronological ordering.
 */
export const PREDICTIVE_PERSIST_VERSION = 7;

/** The canonical SQLite key holding the persisted predictive slice. */
export const PREDICTIVE_PERSIST_NAME = 'almamesh-predictive';

/**
 * The slice `partialize` persists. Written ONLY when `status === 'ready'` (a
 * completed result); a `loading`/`error` state is flattened to `idle` so a
 * reload mid-compute or a cached failure never re-serves a broken/half state.
 */
export interface PersistedPredictiveState {
  status: PredictiveStatus;
  error?: string;
  transitCtx?: TransitCtx;
  vargaCtxFull?: VargaCtxFull;
  strengthCtx?: StrengthCtx;
  domainsCtx?: DomainsCtx;
  /** Cached calculations (v2+); per-boot receipts/signer are never durable. */
  rawContexts?: CachedPredictiveContexts;
  profileKey?: string;
  requestKey?: string;
}

/** The clean idle snapshot both `migrate` and the rehydration coercer fall back to. */
const IDLE_PERSISTED: PersistedPredictiveState = {
  status: 'idle',
  error: undefined,
  ...EMPTY_CONTEXTS,
  profileKey: undefined,
  requestKey: undefined,
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Keep cached calculations, but never carry per-Worker-boot proof across reloads. */
export function withoutBootProof(
  raw: CachedPredictiveContexts | undefined,
): CachedPredictiveContexts | undefined {
  if (!raw) return undefined;
  const {
    domain_strength_receipts: _receipts,
    strength_signer_public_key: _signer,
    ...calculations
  } = raw;
  return calculations;
}

/** Persist ONLY a completed (`ready`) result + its identity; else persist idle. */
function partializePredictive(state: PredictiveStore): PersistedPredictiveState {
  if (state.status !== 'ready') {
    return IDLE_PERSISTED;
  }
  return {
    status: 'ready',
    error: undefined,
    transitCtx: state.transitCtx,
    vargaCtxFull: state.vargaCtxFull,
    strengthCtx: state.strengthCtx,
    domainsCtx: state.domainsCtx,
    rawContexts: withoutBootProof(state.rawContexts),
    profileKey: state.profileKey,
    requestKey: state.requestKey,
  };
}

/** The four raw engine slices a persisted `rawContexts` must carry. */
const RAW_CONTEXT_KEYS = [
  'transit_context',
  'varga_context_full',
  'strength_context',
  'domains_context',
] as const;

/**
 * Structurally validate a persisted `rawContexts` blob: a plain record whose
 * four engine slices are each plain records. Anything else (tampered storage,
 * a partial write, an old shape) is DROPPED — the LLM composition layer then
 * degrades to natal-only, exactly like a v1 blob. Never throws.
 */
function coerceRawContexts(value: unknown): CachedPredictiveContexts | undefined {
  if (!isPlainRecord(value)) {
    return undefined;
  }
  return RAW_CONTEXT_KEYS.every((key) => isPlainRecord(value[key]))
    ? withoutBootProof(value as unknown as CachedPredictiveContexts)
    : undefined;
}

/**
 * A transit context persisted by a build older than the station fields lacks
 * `station_direction`/`station_sign` on every timeline event. Rehydration does
 * not run the adapter again, so fill them with the `null` the type promises.
 */
function coercePersistedTransitCtx(value: unknown): TransitCtx | undefined {
  const ctx = value as TransitCtx | undefined;
  if (!isPlainRecord(ctx?.timeline) || !Array.isArray(ctx.timeline.events)) {
    return ctx;
  }
  const events = (ctx.timeline.events as unknown[]).filter(isPlainRecord).map(
    (event): TransitTimelineEventData => ({
      ...(event as unknown as TransitTimelineEventData),
      station_direction: (event.station_direction as TransitTimelineEventData["station_direction"]) ?? null,
      station_sign: (event.station_sign as TransitTimelineEventData["station_sign"]) ?? null,
    }),
  );
  return { ...ctx, timeline: { ...ctx.timeline, events } };
}

/**
 * Coerce ANY persisted blob into a SAFE snapshot. Only a fully-formed `ready`
 * result (its contexts plus a `requestKey` identity) survives a reload; a
 * persisted `loading`/`error`/unknown shape is flattened to a clean `idle` so a
 * reload mid-compute or a cached failure never wedges the store or serves stale
 * or half-computed data.
 */
export function coercePersistedPredictive(persisted: unknown): PersistedPredictiveState {
  if (
    !isPlainRecord(persisted) ||
    persisted.status !== 'ready' ||
    typeof persisted.requestKey !== 'string'
  ) {
    return IDLE_PERSISTED;
  }
  return {
    status: 'ready',
    error: undefined,
    transitCtx: coercePersistedTransitCtx(persisted.transitCtx),
    vargaCtxFull: persisted.vargaCtxFull as VargaCtxFull | undefined,
    strengthCtx: persisted.strengthCtx as StrengthCtx | undefined,
    domainsCtx: persisted.domainsCtx as DomainsCtx | undefined,
    // Absent on v1 blobs, and DROPPED when malformed: LLM composition then
    // degrades to natal-only (never an error, never a throw).
    rawContexts: coerceRawContexts(persisted.rawContexts),
    profileKey: typeof persisted.profileKey === 'string' ? persisted.profileKey : undefined,
    requestKey: persisted.requestKey,
  };
}

/**
 * Older versions predate corrected circular contacts (v5); v1-v3 also predate
 * the time-travel timeline correction. Their derived timings may be stale.
 * The snapshot is derived data, so it becomes a clean idle slate and the next
 * `ensurePredictive` recomputes it. Current-version blobs never reach `migrate`;
 * they flow through `merge`, which applies the proof-expiry rule.
 */
export function migratePredictivePersistedState(
  _persisted: unknown,
  _fromVersion: number,
): PersistedPredictiveState {
  return IDLE_PERSISTED;
}

/** Merge the (coerced) persisted slice onto the live store, keeping its actions. */
function mergePredictivePersisted(persisted: unknown, current: PredictiveStore): PredictiveStore {
  return { ...current, ...coercePersistedPredictive(persisted) };
}

export const predictiveStoreCreator: StateCreator<PredictiveStore> = (set, get) => {
  let inFlightProofRefresh: { key: string; promise: Promise<void> } | null = null;

  return {
    status: 'idle',
    error: undefined,
    ...EMPTY_CONTEXTS,
    profileKey: undefined,
    requestKey: undefined,

    async ensurePredictive(runtime, input, options) {
      const key = predictiveRequestKey(input);
      const { status, requestKey, rawContexts } = get();
      if (status === 'loading' && requestKey === key) {
        return; // already computing this exact request
      }
      const needsProofRefresh =
        Boolean(options?.requireProof) &&
        rawContexts !== undefined &&
        (!rawContexts.domain_strength_receipts || !rawContexts.strength_signer_public_key);
      if (status === 'ready' && requestKey === key && !needsProofRefresh) {
        return; // idempotent: already computed (and carries proof when rawContexts exist)
      }
      if (inFlightProofRefresh?.key === key) {
        await inFlightProofRefresh.promise;
        return;
      }
      const refreshingProofOnly = status === 'ready' && requestKey === key;
      if (!refreshingProofOnly) {
        set({
          status: 'loading',
          error: undefined,
          ...EMPTY_CONTEXTS,
          profileKey: input.profileKey,
          requestKey: key,
        });
      }
      const runSealOnly = async (): Promise<boolean> => {
        const domains = get().rawContexts?.domains_context;
        if (domains === undefined || runtime.sealStrengthReceipts === undefined) {
          return false;
        }
        try {
          const proof = await runtime.sealStrengthReceipts(domains);
          if (get().requestKey !== key) {
            return true; // superseded while sealing; do not recompute for it
          }
          const current = get().rawContexts;
          if (current === undefined) {
            return true; // nothing left to merge onto
          }
          set({
            status: 'ready',
            error: undefined,
            rawContexts: {
              ...current,
              domain_strength_receipts: proof.receipts,
              strength_signer_public_key: proof.signerPublicKey,
            },
          });
          return true;
        } catch {
          return false; // fall back to the full recompute
        }
      };
      const runProofRefresh = async (): Promise<void> => {
        if (await runSealOnly()) return;
        await runCompute();
      };
      const runCompute = async (): Promise<void> => {
        try {
          const raw = await runtime.computePredictive({
            datetimeUtc: input.datetimeUtc,
            latitude: input.latitude,
            longitude: input.longitude,
            referenceInstant: input.referenceInstant,
            utcOffsetMinutes: input.utcOffsetMinutes,
            ...(input.ayanamsaType !== undefined && input.ayanamsaType !== 'LAHIRI'
              ? { ayanamsaType: input.ayanamsaType }
              : {}),
          });
          if (get().requestKey !== key) {
            return; // superseded by a newer profile/instant while in flight
          }
          set({
            status: 'ready',
            error: undefined,
            transitCtx: toTransitCtx(raw.transit_context),
            vargaCtxFull: toVargaCtx(raw.varga_context_full),
            strengthCtx: toStrengthCtx(raw.strength_context),
            domainsCtx: toDomainsCtx(raw.domains_context, raw.domain_strength_assays),
            rawContexts: raw,
          });
        } catch (err) {
          if (get().requestKey !== key) {
            return; // a newer request owns the store now; keep its state
          }
          if (refreshingProofOnly) {
            return; // preserve the valid cached contexts; export degrades Avow to Unavailable
          }
          set({
            status: 'error',
            error: err instanceof Error ? err.message : String(err),
            ...EMPTY_CONTEXTS,
          });
        }
      };
      if (refreshingProofOnly) {
        const promise = (needsProofRefresh ? runProofRefresh() : runCompute()).finally(() => {
          if (inFlightProofRefresh?.promise === promise) {
            inFlightProofRefresh = null;
          }
        });
        inFlightProofRefresh = { key, promise };
        await promise;
        return;
      }
      await runCompute();
    },

    reset() {
      inFlightProofRefresh = null;
      set({
        status: 'idle',
        error: undefined,
        ...EMPTY_CONTEXTS,
        profileKey: undefined,
        requestKey: undefined,
      });
    },
  };
};

export const usePredictiveStore = create<PredictiveStore>()(
  persist<PredictiveStore, [], [], PersistedPredictiveState>(predictiveStoreCreator, {
    name: PREDICTIVE_PERSIST_NAME,
    version: PREDICTIVE_PERSIST_VERSION,
    storage: createJSONStorage(() => deletionAwareIdbStorage),
    partialize: partializePredictive,
    migrate: migratePredictivePersistedState,
    merge: mergePredictivePersisted,
  }),
);

/** Resolve once the persisted predictive results have finished SQLite hydration. */
export function whenPredictiveHydrated(): Promise<HydrationOutcome> {
  return whenHydrated(usePredictiveStore.persist);
}
