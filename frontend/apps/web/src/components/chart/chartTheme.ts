/**
 * Chart rendering theme — AlmaMesh kundli SVGs.
 *
 * Two variants share one renderer:
 *  - `screen`: the dark "observatory" aesthetic (obsidian fills, brass-gold lagna,
 *    ivory ink). This is the default.
 *  - `paper`: a light/cream print theme for the dedicated PDF report — white/cream
 *    cells, dark-slate grid, dark-ink labels, a subtle gold lagna tint. Solid
 *    fills only (no opacity-dependent legibility) so `print-color-adjust: exact`
 *    reproduces it faithfully.
 *
 * The object is selected ONCE per render by `chartTheme(variant)` and threaded
 * down to every cell — no per-element branching on the variant string, no `any`.
 * Planet accent colors come from the engine (`ChartPlanet.color`, sourced from
 * `@almamesh/constants` PLANET_COLORS); `planetInk` moves the ones that would be
 * hard to read toward ivory on screen and toward ink on paper. This is a DISPLAY
 * transform only — it never touches chart math.
 */

export type ChartVariant = 'screen' | 'paper';

/** Resolved color tokens for one chart variant. All values are solid (no alpha). */
export interface ChartTheme {
  /** Outer frame + empty-cell background. */
  readonly background: string;
  /** Cell fill for a normal (non-lagna, unselected) cell. */
  readonly cellFill: string;
  /** Grid / border / structural-line stroke. */
  readonly gridStroke: string;
  /** Lagna (ascendant) cell fill. */
  readonly lagnaFill: string;
  /** Lagna / selected-cell stroke + the "La" marker + retrograde glyph. */
  readonly accent: string;
  /** Selected-cell stroke (highlight ring). */
  readonly selectedStroke: string;
  /** Primary readable ink: planet labels fall back to this, centre label. */
  readonly ink: string;
  /** Sign abbreviation / sign text. */
  readonly signText: string;
  /** Faint engraved labels: house numbers, sign numbers, secondary degree text. */
  readonly mutedText: string;
}

const SCREEN_THEME: ChartTheme = {
  background: '#0B0E17',
  cellFill: '#11151F',
  gridStroke: '#262B38',
  lagnaFill: '#1A1F2E',
  accent: '#C9A24B',
  selectedStroke: '#C9A24B',
  ink: '#F4F1E8',
  signText: '#C7C2B2',
  mutedText: '#8A8576',
};

const PAPER_THEME: ChartTheme = {
  background: '#FBF7EE',
  cellFill: '#FFFFFF',
  gridStroke: '#4B5563',
  lagnaFill: '#FEF3C7',
  accent: '#B8860B',
  selectedStroke: '#B8860B',
  ink: '#111827',
  signText: '#1F2937',
  mutedText: '#4B5563',
};

/** Select the resolved theme for a chart variant (`screen` is the default). */
export function chartTheme(variant: ChartVariant): ChartTheme {
  return variant === 'paper' ? PAPER_THEME : SCREEN_THEME;
}

/** Below this luminance (0–255) an accent is too dark to read on the dark chart. */
const SCREEN_TOO_DARK = 130;
/** How far a dark accent moves toward ivory: enough for 4.5:1 in every house. */
const SCREEN_LIFT = 0.35;
/** Above this luminance (0–255) an accent is too pale to read on white paper. */
const PAPER_TOO_PALE = 150;

/** 0–255 colour channels. */
interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** Parse a `#RRGGBB` hex color into 0–255 channels. Falls back to mid-gray. */
function parseHex(hex: string): Rgb {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return { r: 128, g: 128, b: 128 };
  const value = Number.parseInt(match[1], 16);
  return { r: (value >> 16) & 0xff, g: (value >> 8) & 0xff, b: value & 0xff };
}

/** Serialize 0–255 channels back to `#RRGGBB`. */
function toHex(r: number, g: number, b: number): string {
  const part = (n: number): string =>
    Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

/** Mix a colour toward another one: 0 keeps it, 1 replaces it. */
function blend(from: Rgb, toward: Rgb, amount: number): string {
  const channel = (c: keyof Rgb): number => from[c] + (toward[c] - from[c]) * amount;
  return toHex(channel('r'), channel('g'), channel('b'));
}

/** Relative luminance (0–255 scale) of an RGB color — perceptual weighting. */
function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * A planet accent color legible on the variant's background.
 *
 * On `screen` a too-dark accent (e.g. lapis Saturn `#3A4FB0`) moves toward
 * ivory. On `paper` a too-light one (e.g. silver Moon `#D8D4C6`) moves toward
 * ink. The rest pass through unchanged. Display only — no math.
 */
export function planetInk(engineColor: string, variant: ChartVariant): string {
  const accent = parseHex(engineColor);
  const lum = luminance(accent);
  if (variant === 'screen') {
    return lum < SCREEN_TOO_DARK ? blend(accent, parseHex(SCREEN_THEME.ink), SCREEN_LIFT) : engineColor;
  }
  if (lum <= PAPER_TOO_PALE) return engineColor;
  const amount = Math.min(0.7, (lum - PAPER_TOO_PALE) / (255 - PAPER_TOO_PALE) + 0.3);
  return blend(accent, parseHex(PAPER_THEME.ink), amount);
}
