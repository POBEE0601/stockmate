"use client";

import { motion } from "framer-motion";
import { SECTOR_COLOR } from "@/lib/portfolio";
import { spring } from "@/lib/motion";
import type { SectorSlice } from "@/lib/types";

export function Donut({ slices }: { slices: SectorSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const gap = slices.length > 1 ? 10 : 0;
  const lengths = slices.map((slice) =>
    Math.max(0, (slice.value / total) * (circumference - gap * slices.length)),
  );
  const arcs = lengths.flatMap((length, index) => {
    const slice = slices[index];
    if (!slice) return [];
    const cursor = lengths.slice(0, index).reduce((sum, value) => sum + value + gap, 0);
    return [{ slice, length, offset: cursor }];
  });
  const top = slices[0];

  return (
    <div className="relative mx-auto h-[210px] w-[210px]">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" role="img" aria-label="업종 비중">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="16" />
        {arcs.map((arc) => (
          <motion.circle
            key={arc.slice.label}
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={SECTOR_COLOR[arc.slice.label] ?? "rgba(255,255,255,0.55)"}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${arc.length} ${circumference - arc.length}`}
            strokeDashoffset={-arc.offset}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={spring}
          />
        ))}
      </svg>
      {top ? (
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-xs text-white/45">{top.label}</div>
            <div className="mt-1 text-2xl tabular-nums">{top.weight.toFixed(0)}%</div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
