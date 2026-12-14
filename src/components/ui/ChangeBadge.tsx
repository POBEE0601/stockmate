import { formatPct } from "@/lib/format";
import { signedColor, withAlpha, type Tone } from "@/lib/tone";

export function ChangeBadge({ pct, tone }: { pct: number; tone: Tone }) {
  const color = signedColor(pct, tone);
  return (
    <span
      className="inline-flex min-w-[4.6rem] justify-center rounded-full px-2 py-1 text-xs tabular-nums"
      style={{ color, background: withAlpha(color.startsWith("#") ? color : "#ffffff", color.startsWith("#") ? 0.14 : 0.08) }}
    >
      {formatPct(pct)}
    </span>
  );
}
