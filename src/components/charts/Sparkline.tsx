"use client";

import { chartGeometry } from "@/components/charts/geometry";

export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const { line } = chartGeometry(values, 108, 36, 3);
  return (
    <svg viewBox="0 0 108 36" className="h-9 w-[108px]" aria-hidden>
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
