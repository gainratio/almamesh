// Pure type-only entrypoint for the engine's data contracts.
//
// These modules import nothing from the runtime/sync tier (`@gainratio/browser`),
// so consumers that only need the engine's *shapes* (e.g. the store's pure
// translation layer) can depend on this barrel without pulling the Pyodide
// worker, OPFS sync, or the edge-proc path dependency into their type graph.

export type {
  ChartSnapshot,
  HouseCusp,
  LagnaData,
  PlanetPosition,
  DashaPeriod,
  MahaDashaPeriod,
  SiderealChart,
  VimshottariDasha,
  YogaActivationStatus,
  YogaAspectLink,
  YogaCancellation,
  YogaDashaActivation,
  YogaDashaLevel,
  YogaDashaLink,
  YogaData,
  YogaDispositorChain,
  YogaFact,
  YogaFormationRule,
  YogaGrade,
  YogaMitigatingFactor,
  YogaMitigationKind,
  YogaStrengthFactor,
  NavamsaChart,
  VargaPlanet,
} from "./pyodide/chart";
export type {
  AyanamsaType,
  BirthInput,
  BootConfig,
  DayPanchangMark,
  MeshBirthInput,
  MeshEdgeInput,
  MoonEnds,
  MoonMark,
  MoonWindow,
  MoonWindowDayInput,
  MoonWindowEvent,
  MoonWindowInput,
  MoonWindowNatalMoonInput,
  MuddaDashaPeriod,
  MunthaInfo,
  PanchavargiyaBala,
  PredictiveCallOptions,
  PredictiveInput,
  PyodideAsset,
  ShashtiamsaAmsa,
  StrengthReceiptsProof,
  TajakaYoga,
  VargaDetailInput,
  VargaDetailPlacement,
  VargaDetailPlanetInput,
  VargaDetailResult,
  VargaLagnaSensitivity,
  VarshaphalaContext,
  VarshaphalaInput,
  VarsheshaCandidate,
} from "./pyodide/protocol";
// Additive predictive contexts (transits, full vargas, strength, life domains)
// — the exact serialized shapes of the optional `*_context` keys above.
export type {
  PredictiveContexts,
  AshtakavargaContext,
  BalaValue,
  BhinnashtakavargaChart,
  CurrentEmphasis,
  DashaTransitFusion,
  DashaYearConvention,
  DivisionalChartId,
  DomainWindow,
  DomainWindowSource,
  FunctionalNature,
  PeriodDashaLevel,
  PeriodDashaSpan,
  PeriodLordSpan,
  PeriodNatalLord,
  LordStrength,
  PeriodPlacement,
  PeriodRelation,
  PeriodPanchang,
  PeriodReadingContext,
  PeriodReadingSlice,
  PeriodSandhi,
  PeriodSegment,
  PeriodSkySpan,
  PeriodTheme,
  PeriodThemeAgreement,
  PeriodThemeDasha,
  PeriodThemeWindow,
  PeriodTransitLord,
  PeriodWindow,
  PeriodYogini,
  ThemeConfidence,
  ThemeDirection,
  GocharaContext,
  HouseSignificator,
  KalaBala,
  KarakaSignificator,
  LifeDomainForecast,
  LifeDomainName,
  LifeDomainsContext,
  PlanetShadbala,
  SadeSatiContext,
  SadeSatiPhase,
  SadeSatiSegment,
  SarvashtakavargaChart,
  ShadbalaContext,
  ShadvargaOwnSign,
  SlowTransitHit,
  SthanaBala,
  StrengthBand,
  StrengthContext,
  StrengthSummary,
  DomainStrengthAssayResult,
  StationDirection,
  TimelineEvent,
  TransitContext,
  TransitEventKind,
  TransitPlacement,
  TransitSeverity,
  TransitTimeline,
  VargaChartFull,
  VargaContextFull,
  VargaPlacementFull,
  VargaPlacementSummary,
  VargottamaFlag,
  VimshopakaScore,
} from "./pyodide/predictive";
// The Ed25519-sealed strength-summary receipt (tamper-evidence, not
// attestation — see ./pyodide/strengthReceipt for the honesty covenant).
export type { DomainStrengthReceipt, DomainStrengthSubject } from "./pyodide/strengthReceipt";
// The relational MESH edge between two charts — the exact serialized shape of
// the worker's `computeMeshEdge` result (backend schemas/mesh.py).
export type {
  AshtakootaResult,
  ChartOverlay,
  CompatibilityBand,
  ContactKind,
  DashaSynchronyResult,
  DoshaCancellation,
  DoshaFlag,
  DoshaMatchResult,
  GrahaCondition,
  KarakaAssessment,
  KootaName,
  KootaResult,
  MangalDoshaResult,
  MangalReference,
  MangalReferenceResult,
  MatchRole,
  MeshDoshaName,
  MeshEdgeContext,
  MeshRelationship,
  MoonSummary,
  NatalPoint,
  OverlayContact,
  OverlayPair,
  OverlayPlacement,
  RelationSignificators,
  SynchronySegment,
} from "./pyodide/mesh";
// Rectification wire shapes: the camelCase input and the snake_case raw result
// emitted by `model_dump(mode="json")` on the backend Pydantic models.
export type {
  EventEvidenceRaw,
  RectificationCandidateRaw,
  RectificationInput,
  RectificationResultRaw,
} from "./pyodide/rectification";

import type {
  BirthInput,
  MeshEdgeInput,
  MoonWindow,
  MoonWindowInput,
  PredictiveCallOptions,
  PredictiveInput,
  StrengthReceiptsProof,
  VargaDetailInput,
  VargaDetailResult,
} from "./pyodide/protocol";
import type { SiderealChart } from "./pyodide/chart";
import type { MeshEdgeContext } from "./pyodide/mesh";
import type { LifeDomainsContext, PredictiveContexts } from "./pyodide/predictive";
import type { RectificationInput, RectificationResultRaw } from "./pyodide/rectification";

/**
 * The ready-engine surface a consumer calls. Declared here (not re-exported from
 * `./pyodide/runtime`) so type-only consumers — e.g. the hooks layer — get the
 * shape WITHOUT pulling the runtime/sync graph (`@gainratio/browser`) into their
 * build. Kept structurally identical to the `ChartEngine` the runtime returns.
 */
export interface ChartEngine {
  /** Signed bundle manifest identity, exposed by the memo wrapper. */
  identity?(): string;
  generateChart(birth: BirthInput): Promise<SiderealChart>;
  /** LAZY predictive payload at an EXPLICIT instant (~35s under Pyodide). */
  computePredictive(input: PredictiveInput, options?: PredictiveCallOptions): Promise<PredictiveContexts>;
  /** Re-mint the current-boot Avow proof over an already-computed domains context (no Python). */
  sealStrengthReceipts(domains: LifeDomainsContext): Promise<StrengthReceiptsProof>;
  /** The Moon at the ends of a place's local days, plus an optional event (explicit instants). */
  computeMoonWindow(input: MoonWindowInput): Promise<MoonWindow>;
  /** Relational MESH edge between two birth inputs (explicit instants only). */
  computeMeshEdge(input: MeshEdgeInput): Promise<MeshEdgeContext>;
  /** Birth-time rectification: score life events against candidate times. */
  computeRectification(input: RectificationInput): Promise<RectificationResultRaw>;
  /** Divisional varga chart detail: houses, dignities, cusp sensitivity, and D60 Shashtiamsa. */
  computeVargaDetail(input: VargaDetailInput): Promise<VargaDetailResult>;
}
