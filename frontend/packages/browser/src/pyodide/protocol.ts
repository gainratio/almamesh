// The postMessage wire contract between the main thread and the Pyodide chart
// Worker. Discriminated on `kind`/`ok`, correlated by `id` — mirroring the
// edge-proc EngineClient/worker protocol.

import type { BootFaultKind } from "./bootFaultInjection";
import type { SiderealChart } from "./chart";
import type { MatchRole, MeshEdgeContext, MeshRelationship } from "./mesh";
import type { LifeDomainsContext, PredictiveContexts } from "./predictive";
import type { RectificationInput, RectificationResultRaw } from "./rectification";
import type { DomainStrengthReceipt } from "./strengthReceipt";

/** Supported sidereal zero-point conventions (mirrors backend `AyanamsaType`). */
export type AyanamsaType = "LAHIRI" | "TRUE_CHITRA" | "RAMAN" | "KP" | "FAGAN_BRADLEY";

/**
 * Birth data for a chart. All four fields are REQUIRED: birth data alone does
 * not determine a chart, because `referenceDate` picks which Vimshottari maha
 * dasha is "current". It used to be optional, and the shipped app never passed
 * it, so the engine substituted the wall clock and the SAME input produced a
 * different chart on a different day. With the instant recorded as an input,
 * `generateChart` is a pure function of this object.
 */
export interface BirthInput {
  readonly datetimeUtc: string; // ISO-8601 UTC
  readonly latitude: number;
  readonly longitude: number;
  readonly referenceDate: string; // ISO-8601 — explicit, never wall-clock
  /** Optional sidereal zero-point convention; omitted means LAHIRI (default). */
  readonly ayanamsaType?: AyanamsaType;
}

/**
 * How a predictive result is retained by the engine memo. `"period"` marks a
 * time-travel compute (a day other than today): it counts against the
 * device-tier period bound (5 / 3 / 1), never the Life Atlas's entries.
 */
export interface PredictiveCallOptions {
  readonly retention?: "default" | "period";
}

/**
 * Input for the LAZY predictive computation (transits + vargas + strength +
 * life domains). Like `BirthInput.referenceDate`, `referenceInstant` is
 * REQUIRED — the engine never silently reads the wall clock; the caller pins
 * the instant, which pins both the "current" dasha and the transit "now".
 */
export interface PredictiveInput {
  readonly datetimeUtc: string; // ISO-8601 UTC birth instant
  readonly latitude: number;
  readonly longitude: number;
  readonly referenceInstant: string; // ISO-8601 — explicit, never wall-clock
  /**
   * The birthplace's civil UTC offset at the birth instant, in whole minutes
   * (330 for IST, 780 for Apia). Kalabala reads each Vedic weekday off the
   * CIVIL date of its sunrise, so the engine needs it; it has no tz database.
   */
  readonly utcOffsetMinutes: number;
  /**
   * The engine timeline's length in months. Omitted means the engine's default
   * 12. Only 24 is ever sent, so 12-month keys (store, memo) never change.
   */
  readonly windowMonths?: 24;
  /**
   * The period reading's INCLUSIVE last UTC day ("YYYY-MM-DD") inside the
   * window. Omitted means the reference day only (today's Day reading), so
   * today's store and memo keys never change. The engine refuses a day before
   * the reference day or past the window.
   */
  readonly readingEnd?: string;
  /** Optional sidereal zero-point convention; omitted means LAHIRI (default). */
  readonly ayanamsaType?: AyanamsaType;
}

/** One bare birth input of a mesh pair — the worker recomputes its chart on-device. */
export interface MeshBirthInput {
  readonly datetimeUtc: string; // ISO-8601 UTC birth instant
  readonly latitude: number;
  readonly longitude: number;
}

/**
 * Input for the relational MESH edge between TWO birth inputs. No chart
 * crosses the worker boundary: both natal contexts are recomputed internally
 * (fast, deterministic). Every instant is REQUIRED and explicit —
 * `referenceInstant` pins both charts' "current" dasha, `windowStart`/
 * `windowEnd` bound the dasha synchrony; the engine never reads the wall
 * clock. Roles are explicit per the engine's no-guessing Melapaka rule.
 */
export interface MeshEdgeInput {
  readonly a: MeshBirthInput;
  readonly b: MeshBirthInput;
  readonly relationship: MeshRelationship;
  readonly roleA: MatchRole;
  readonly roleB: MatchRole; // must differ from roleA (engine-enforced)
  readonly windowStart: string; // ISO-8601 — synchrony window, explicit
  readonly windowEnd: string; // ISO-8601 — synchrony window, explicit
  readonly referenceInstant: string; // ISO-8601 — explicit, never wall-clock
  /** Optional sidereal zero-point convention; omitted means LAHIRI (default). */
  readonly ayanamsaType?: AyanamsaType;
}

/** A binary asset seeded into the Pyodide filesystem (e.g. the ephemeris). */
export interface PyodideAsset {
  readonly filename: string;
  readonly bytes: Uint8Array;
}

/**
 * Everything the worker needs to boot Pyodide OFFLINE and load the AlmaMesh
 * engine. `pyodideIndexUrl` points at a self-hosted Pyodide dist (its own
 * wasm + the numpy/pydantic/pyyaml/dateutil/pytz/certifi lock), so loadPackage
 * never touches the CDN. `wheels` + `skyfieldData` come from the signed bundle.
 */
export interface BootConfig {
  readonly pyodideIndexUrl: string;
  // Wheels installed in array order, each deps:false — caller orders leaf-first
  // (jplephem, sgp4, skyfield, ...) with the almamesh engine wheel last. Each
  // `filename` MUST keep wheel naming so micropip can parse name/version.
  readonly wheels: readonly PyodideAsset[];
  // Seeded into ~/.skyfield-data so the Skyfield Loader + timescale stay offline:
  // de421.bsp AND finals2000A.all (the latter is fetched from IERS if absent).
  readonly skyfieldData: readonly PyodideAsset[];
}

/** Start Pyodide + its stdlib packages early; needs no bundle bytes. */
export interface PrewarmRequest {
  readonly kind: "prewarm";
  readonly id: number;
  readonly pyodideIndexUrl: string;
}

export interface BootRequest {
  readonly kind: "boot";
  readonly id: number;
  readonly config: BootConfig;
  /** Exit-gate hooks builds only (./bootFaultInjection.ts): fault before booting. */
  readonly injectWasmTrap?: BootFaultKind;
}

export interface GenerateChartRequest {
  readonly kind: "generateChart";
  readonly id: number;
  readonly birth: BirthInput;
}

export interface ComputePredictiveRequest {
  readonly kind: "computePredictive";
  readonly id: number;
  readonly input: PredictiveInput;
}

/**
 * Re-mint the current-boot Avow proof over an ALREADY-COMPUTED domains context
 * (the persisted `rawContexts.domains_context`). No Python runs: the Worker
 * only seals each domain's `strength_summary` with this boot's device key, so a
 * returning visit can restore proof without the ~30s predictive recompute.
 */
export interface SealStrengthReceiptsRequest {
  readonly kind: "sealStrengthReceipts";
  readonly id: number;
  readonly domains: LifeDomainsContext;
}

/** Current-boot proof over a domain-strength snapshot: receipts + signer key. */
export interface StrengthReceiptsProof {
  /** Keyed by life domain; one receipt per `domains.forecasts` entry. */
  readonly receipts: Readonly<Record<string, DomainStrengthReceipt>>;
  /** The device-local, per-boot signer these receipts were sealed under. */
  readonly signerPublicKey: string;
}

/** An event's instant and place; its Moon and lagna sign are read on-device. */
export interface MoonWindowEvent {
  readonly datetimeUtc: string;
  readonly latitude: number;
  readonly longitude: number;
}

export interface MoonWindowDayInput {
  readonly date: string;
  readonly datetimeUtc: string;
  readonly vara?: string;
}

export interface MoonWindowNatalMoonInput {
  readonly sign: string;
  readonly nakshatra: string;
}

export interface DayPanchangMark {
  readonly date: string;
  readonly vara: string;
  readonly sign: string;
  readonly nakshatra: string;
  readonly pada: number;
  readonly nakshatra_lord: string;
  readonly tithi: number;
  readonly tithi_name: string;
  readonly paksha: "shukla" | "krishna";
  readonly yoga: string;
  readonly karana: string;
  readonly house_from_moon: number | null;
  readonly tara_number: number | null;
  readonly tara_name: string | null;
  readonly day_quality: "supportive" | "mixed" | "caution" | null;
}

/** A place's local window as two UTC instants, plus optional event and daily marks. */
export interface MoonWindowInput {
  /** ISO UTC instant: the place's local 00:00 on the first day. */
  readonly placeStartUtc: string;
  /** ISO UTC instant: the place's local 00:00 after the last day. */
  readonly placeEndUtc: string;
  readonly event?: MoonWindowEvent;
  readonly days?: readonly MoonWindowDayInput[];
  readonly natalMoon?: MoonWindowNatalMoonInput;
}

/** The Moon's sign, nakshatra, tithi and paksha at one instant. */
export interface MoonMark {
  readonly sign: string;
  readonly nakshatra: string;
  readonly tithi: number;
  readonly paksha: "shukla" | "krishna";
}

export interface MoonEnds {
  readonly at_start: MoonMark;
  readonly at_end: MoonMark;
}

export interface MoonWindow {
  readonly at_place: MoonEnds;
  readonly event: { readonly lagna_sign: string; readonly moon: MoonMark } | null;
  readonly days?: readonly DayPanchangMark[];
}

export interface VargaDetailPlanetInput {
  readonly longitude: number;
  readonly isCombust?: boolean;
}

export interface VargaDetailInput {
  readonly chart: string;
  readonly lagnaLongitude: number;
  readonly planets: Readonly<Record<string, VargaDetailPlanetInput>>;
}

export interface ShashtiamsaAmsa {
  readonly number: number;
  readonly name: string;
  readonly nature: "saumya" | "krura";
}

export interface VargaDetailPlacement {
  readonly graha: string;
  readonly sign: string;
  readonly sign_lord: string;
  readonly house: number;
  readonly dignity: "exalted" | "own" | "debilitated" | "neutral";
  readonly is_combust: boolean;
  readonly same_sign_as_d1: boolean;
  readonly vargottama: boolean;
  readonly shashtiamsa: ShashtiamsaAmsa | null;
}

export interface VargaLagnaSensitivity {
  readonly nominal_window_minutes: number;
  readonly margin_prev_deg: number;
  readonly margin_next_deg: number;
  readonly approx_minutes_to_cusp: number;
  readonly high_time_sensitivity: boolean;
}

export interface VargaDetailResult {
  readonly chart: string;
  readonly lagna_sign: string;
  readonly lagna_sign_lord: string;
  readonly lagna_vargottama: boolean;
  readonly lagna_shashtiamsa: ShashtiamsaAmsa | null;
  readonly sensitivity: VargaLagnaSensitivity;
  readonly placements: Readonly<Record<string, VargaDetailPlacement>>;
}

export interface ComputeMoonWindowRequest {
  readonly kind: "computeMoonWindow";
  readonly id: number;
  readonly input: MoonWindowInput;
}

export interface ComputeMeshEdgeRequest {
  readonly kind: "computeMeshEdge";
  readonly id: number;
  readonly input: MeshEdgeInput;
}

export interface ComputeRectificationRequest {
  readonly kind: "computeRectification";
  readonly id: number;
  readonly input: RectificationInput;
}

export interface VarshaphalaInput {
  readonly datetimeUtc: string; // ISO-8601 UTC birth instant
  readonly latitude: number;
  readonly longitude: number;
  readonly targetYear: number;
  readonly referenceDate: string; // ISO-8601 — explicit, never wall-clock
  readonly ayanamsaType?: AyanamsaType;
}

export interface MunthaInfo {
  readonly sign: string;
  readonly sign_lord: string;
  readonly house_from_varsha_lagna: number;
  readonly natal_lagna_sign: string;
  readonly completed_years: number;
}

export interface PanchavargiyaBala {
  readonly kshetra: number;
  readonly uchcha: number;
  readonly hadda: number;
  readonly drekkana: number;
  readonly navamsa: number;
  readonly total: number;
  readonly dignity_band: "strong" | "moderate" | "weak";
}

export interface VarsheshaCandidate {
  readonly graha: string;
  readonly roles: readonly string[];
  readonly panchavargiya_total: number;
  readonly aspects_varsha_lagna: boolean;
}

export interface MuddaDashaPeriod {
  readonly lord: string;
  readonly start_utc: string;
  readonly end_utc: string;
  readonly duration_days: number;
  readonly is_current: boolean;
}

export interface TajakaYoga {
  readonly name: "Ithasala" | "Easarpha";
  readonly kind: "applying" | "separating";
  readonly faster_planet: string;
  readonly slower_planet: string;
  readonly aspect_type: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  readonly orb_degrees: number;
  readonly deep_orb: boolean;
}

export interface VarshaphalaContext {
  readonly target_year: number;
  readonly completed_years: number;
  readonly solar_return_utc: string;
  readonly next_solar_return_utc: string;
  readonly ayanamsa_type: string;
  readonly ayanamsa_value: number;
  readonly natal_sun_longitude: number;
  readonly return_sun_longitude: number;
  readonly is_day_chart: boolean;
  readonly varsha_chart: SiderealChart;
  readonly muntha: MunthaInfo;
  readonly varshesha: string;
  readonly varshesha_candidates: readonly VarsheshaCandidate[];
  readonly panchavargiya_bala: Readonly<Record<string, PanchavargiyaBala>>;
  readonly mudda_dasha: readonly MuddaDashaPeriod[];
  readonly tajaka_yogas: readonly TajakaYoga[];
}

export interface ComputeVargaDetailRequest {
  readonly kind: "computeVargaDetail";
  readonly id: number;
  readonly input: VargaDetailInput;
}

export interface ComputeVarshaphalaRequest {
  readonly kind: "computeVarshaphala";
  readonly id: number;
  readonly input: VarshaphalaInput;
}

export type ChartWorkerRequest =
  | PrewarmRequest
  | BootRequest
  | GenerateChartRequest
  | ComputePredictiveRequest
  | SealStrengthReceiptsRequest
  | ComputeMoonWindowRequest
  | ComputeMeshEdgeRequest
  | ComputeRectificationRequest
  | ComputeVargaDetailRequest
  | ComputeVarshaphalaRequest;

export interface PrewarmOk {
  readonly ok: true;
  readonly kind: "prewarm";
  readonly id: number;
}

export interface BootOk {
  readonly ok: true;
  readonly kind: "boot";
  readonly id: number;
}

/** Where a boot is: the Pyodide runtime download, its packages, the bundled
 * wheels, the ephemeris data, or the engine's own Python bootstrap. */
export type BootProgressStage = "pyodide" | "packages" | "wheels" | "data" | "engine";

/**
 * Boot progress, posted by the Worker while a `boot` request is in flight.
 * `bytesReceived` counts every Pyodide asset byte fetched so far (cumulative
 * across files); `bytesTotal` is the current file's declared size, or null.
 * Each report re-arms the client's boot deadline: a slow download is not a
 * dead Worker.
 */
export interface BootProgress {
  readonly stage: BootProgressStage;
  readonly bytesReceived: number;
  readonly bytesTotal: number | null;
}

export interface BootProgressResponse {
  readonly ok: true;
  readonly kind: "bootProgress";
  readonly id: number;
  readonly progress: BootProgress;
}

export interface ChartOk {
  readonly ok: true;
  readonly kind: "generateChart";
  readonly id: number;
  readonly chart: SiderealChart;
}

export interface PredictiveOk {
  readonly ok: true;
  readonly kind: "computePredictive";
  readonly id: number;
  readonly predictive: PredictiveContexts;
}

export interface SealStrengthReceiptsOk {
  readonly ok: true;
  readonly kind: "sealStrengthReceipts";
  readonly id: number;
  readonly receipts: Readonly<Record<string, DomainStrengthReceipt>>;
  readonly signerPublicKey: string;
}

export interface MoonWindowOk {
  readonly ok: true;
  readonly kind: "computeMoonWindow";
  readonly id: number;
  readonly moonWindow: MoonWindow;
}

export interface MeshEdgeOk {
  readonly ok: true;
  readonly kind: "computeMeshEdge";
  readonly id: number;
  readonly meshEdge: MeshEdgeContext;
}

export interface RectificationOk {
  readonly ok: true;
  readonly kind: "computeRectification";
  readonly id: number;
  readonly rectification: RectificationResultRaw;
}

export interface VargaDetailOk {
  readonly ok: true;
  readonly kind: "computeVargaDetail";
  readonly id: number;
  readonly vargaDetail: VargaDetailResult;
}

export interface VarshaphalaOk {
  readonly ok: true;
  readonly kind: "computeVarshaphala";
  readonly id: number;
  readonly varshaphala: VarshaphalaContext;
}

export interface WorkerErr {
  readonly ok: false;
  readonly id: number;
  readonly error: string;
  /** The thrown error's class (`RuntimeError` for a wasm trap), when it was an Error. */
  readonly errorName?: string;
}

export type ChartWorkerResponse =
  | PrewarmOk
  | BootOk
  | BootProgressResponse
  | ChartOk
  | PredictiveOk
  | SealStrengthReceiptsOk
  | MoonWindowOk
  | MeshEdgeOk
  | RectificationOk
  | VargaDetailOk
  | VarshaphalaOk
  | WorkerErr;

/**
 * The minimal Worker surface the client depends on, so tests can inject a fake
 * worker without a real thread (the worker is an I/O boundary).
 */
export interface WorkerLike {
  /** `transfer` moves ArrayBuffers into the Worker (boot assets) instead of cloning them. */
  postMessage(message: ChartWorkerRequest, transfer?: readonly Transferable[]): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent<ChartWorkerResponse>) => void,
  ): void;
  addEventListener(
    type: "error",
    listener: (event: { message?: string }) => void,
  ): void;
  addEventListener(type: "messageerror", listener: () => void): void;
  terminate(): void;
}

// Re-export so callers can import RectificationInput alongside other protocol types.
export type { RectificationInput, RectificationResultRaw, RectificationCandidateRaw, EventEvidenceRaw } from "./rectification";
