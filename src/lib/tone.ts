export type Tone = "mint" | "kr";

export const TONE_COLORS: Record<Tone, { up: string; upDeep: string; down: string }> = {
  mint: { up: "#34D399", upDeep: "#10B981", down: "#C9897C" },
  kr: { up: "#E07A6B", upDeep: "#C45D52", down: "#7E93B8" },
};

export function withAlpha(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const r = Number.parseInt(h.slice(0, 2), 16);
  const g = Number.parseInt(h.slice(2, 4), 16);
  const b = Number.parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function signedColor(pct: number, tone: Tone) {
  const palette = TONE_COLORS[tone];
  if (pct > 0.0001) return palette.up;
  if (pct < -0.0001) return palette.down;
  return "rgba(255,255,255,0.55)";
}
