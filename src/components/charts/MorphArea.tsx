"use client";

import { useEffect, useId, useRef, useState } from "react";
import { animate } from "framer-motion";
import { chartGeometry } from "@/components/charts/geometry";
import { glassClass } from "@/components/ui/Glass";
import { cn } from "@/lib/cn";
import { resample } from "@/lib/series";

const WIDTH = 640;
const HEIGHT = 250;

export function MorphArea({
  values,
  labels,
  color,
  formatValue,
}: {
  values: number[];
  labels: string[];
  color: string;
  formatValue: (value: number) => string;
}) {
  const gradientId = useId();
  const sampled = resample(values, 72);
  const [shown, setShown] = useState(sampled);
  const shownRef = useRef(sampled);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const to = resample(values, 72);
    const from = shownRef.current;
    const controls = animate(0, 1, {
      type: "spring",
      stiffness: 380,
      damping: 30,
      onUpdate: (t) => {
        const next = from.map((value, index) => value + ((to[index] ?? value) - value) * t);
        shownRef.current = next;
        setShown(next);
      },
    });
    return () => controls.stop();
  }, [values]);

  const { line, area, pts, grid } = chartGeometry(shown, WIDTH, HEIGHT, 18);
  const last = pts[pts.length - 1];
  const active = hover != null ? pts[hover] : null;
  const activeValue = hover != null ? shown[hover] : null;
  const labelIndex =
    hover == null || labels.length === 0
      ? -1
      : Math.round((hover / Math.max(1, shown.length - 1)) * (labels.length - 1));
  const label = labelIndex >= 0 ? labels[labelIndex] : "";
  const left = hover == null ? 0 : (hover / Math.max(1, shown.length - 1)) * 100;
  const align = left < 18 ? "start" : left > 82 ? "end" : "center";

  function locate(event: React.PointerEvent<SVGRectElement>) {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.min(shown.length - 1, Math.max(0, Math.round((x / WIDTH) * (shown.length - 1))));
    setHover(index);
  }

  return (
    <div className="relative h-[250px] w-full">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-full w-full" role="img" aria-label="평가자산 추이">
        {grid.map((y) => (
          <line key={y} x1="0" x2={WIDTH} y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
        ))}
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {last ? <circle cx={last.x} cy={last.y} r="3.5" fill={color} /> : null}
        {active ? (
          <line x1={active.x} x2={active.x} y1="10" y2={HEIGHT - 8} stroke="rgba(255,255,255,0.35)" />
        ) : null}
        <rect
          width={WIDTH}
          height={HEIGHT}
          fill="transparent"
          onPointerMove={locate}
          onPointerDown={locate}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {active && activeValue != null ? (
        <div
          className={cn(glassClass, "pointer-events-none absolute top-2 z-10 w-max rounded-2xl px-3 py-2 text-xs")}
          style={{
            left: `${left}%`,
            transform: align === "center" ? "translateX(-50%)" : align === "end" ? "translateX(-100%)" : undefined,
          }}
        >
          <div className="text-white/45">{label}</div>
          <div className="mt-0.5 tabular-nums text-white">{formatValue(activeValue)}</div>
        </div>
      ) : null}
    </div>
  );
}
