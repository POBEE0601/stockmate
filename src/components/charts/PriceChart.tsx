"use client";

import { useState } from "react";
import { chartGeometry } from "@/components/charts/geometry";
import { glassClass } from "@/components/ui/Glass";
import { cn } from "@/lib/cn";
import { formatPrice, formatVolume } from "@/lib/format";
import type { Candle, Currency, Market } from "@/lib/types";

const WIDTH = 640;
const HEIGHT = 320;

export function PriceChart({
  candles,
  mode,
  currency,
  market,
  up,
  down,
}: {
  candles: Candle[];
  mode: "candle" | "line";
  currency: Currency;
  market: Market;
  up: string;
  down: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  if (candles.length === 0) return null;

  const lows = candles.map((candle) => candle.l);
  const highs = candles.map((candle) => candle.h);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const span = max - min || Math.abs(max) * 0.02 || 1;
  const lo = min - span * 0.08;
  const hi = max + span * 0.08;
  const showVolume = candles.some((candle) => candle.v > 1);
  const priceBottom = showVolume ? 228 : 300;
  const volTop = 246;
  const volHeight = 58;
  const vmax = Math.max(...candles.map((candle) => candle.v), 1);
  const slot = WIDTH / candles.length;

  function yPrice(value: number) {
    return 14 + (1 - (value - lo) / (hi - lo)) * (priceBottom - 22);
  }
  function yVol(value: number) {
    return volTop + (1 - value / vmax) * volHeight;
  }

  const closes = candles.map((candle) => candle.c);
  const lineColor = closes[closes.length - 1] >= closes[0] ? up : down;
  const lineGeo = chartGeometry(closes, WIDTH, priceBottom, 14);
  const active = hover != null ? candles[hover] : null;
  const left = hover == null ? 0 : ((hover + 0.5) / candles.length) * 100;
  const align = left < 18 ? "start" : left > 82 ? "end" : "center";

  function locate(event: React.PointerEvent<SVGRectElement>) {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const index = Math.min(candles.length - 1, Math.max(0, Math.floor(x / slot)));
    setHover(index);
  }

  return (
    <div className="relative h-[320px] w-full">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="h-full w-full" role="img" aria-label="가격 차트">
        {[0.28, 0.55, 0.82].map((ratio) => {
          const y = 14 + ratio * (priceBottom - 22);
          return <line key={ratio} x1="0" x2={WIDTH} y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />;
        })}
        {mode === "line" ? (
          <path
            d={lineGeo.line}
            fill="none"
            stroke={lineColor}
            strokeWidth="1.75"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {candles.map((candle, index) => {
          const x = index * slot + slot / 2;
          const rising = candle.c >= candle.o;
          const color = rising ? up : down;
          const bodyWidth = Math.max(1.2, slot * 0.62);
          const top = yPrice(Math.max(candle.o, candle.c));
          const bottom = yPrice(Math.min(candle.o, candle.c));
          return (
            <g key={`${candle.t}-${index}`}>
              {mode === "candle" ? (
                <>
                  <line x1={x} x2={x} y1={yPrice(candle.h)} y2={yPrice(candle.l)} stroke={color} strokeWidth="1" />
                  <rect x={x - bodyWidth / 2} y={top} width={bodyWidth} height={Math.max(1, bottom - top)} fill={color} rx="0.6" />
                </>
              ) : null}
              {showVolume ? (
                <rect
                  x={x - bodyWidth / 2}
                  y={yVol(candle.v)}
                  width={bodyWidth}
                  height={Math.max(1, volTop + volHeight - yVol(candle.v))}
                  fill={color}
                  opacity={mode === "line" ? 0.28 : 0.4}
                />
              ) : null}
            </g>
          );
        })}
        {hover != null ? (
          <line
            x1={hover * slot + slot / 2}
            x2={hover * slot + slot / 2}
            y1="8"
            y2={priceBottom}
            stroke="rgba(255,255,255,0.35)"
          />
        ) : null}
        <rect width={WIDTH} height={HEIGHT} fill="transparent" onPointerMove={locate} onPointerDown={locate} onPointerLeave={() => setHover(null)} />
      </svg>
      {active ? (
        <div
          className={cn(glassClass, "pointer-events-none absolute top-2 z-10 w-max rounded-2xl px-3 py-2 text-xs")}
          style={{
            left: `${left}%`,
            transform: align === "center" ? "translateX(-50%)" : align === "end" ? "translateX(-100%)" : undefined,
          }}
        >
          <div className="text-white/45">{active.t}</div>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 tabular-nums">
            <span className="text-white/45">가격</span>
            <span>{formatPrice(currency, active.c)}</span>
            {mode === "candle" ? (
              <>
                <span className="text-white/45">시가</span>
                <span>{formatPrice(currency, active.o)}</span>
                <span className="text-white/45">고가</span>
                <span>{formatPrice(currency, active.h)}</span>
                <span className="text-white/45">저가</span>
                <span>{formatPrice(currency, active.l)}</span>
              </>
            ) : null}
            <span className="text-white/45">거래량</span>
            <span>{formatVolume(active.v, market)}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
