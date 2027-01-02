/** The least contrast at which small text can be read by most people (WCAG 2.2 AA). */
export const READABLE = 4.5;

/** One channel of `#rrggbb` as light, by the sRGB curve that WCAG uses. */
function light(channel: string): number {
  const value = parseInt(channel, 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((at) => light(hex.slice(at, at + 2)));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** How far apart two `#rrggbb` colours are: 1 is the same colour, 21 is black on white. */
export function contrast(one: string, other: string): number {
  const [darker, lighter] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (lighter + 0.05) / (darker + 0.05);
}
