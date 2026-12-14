"use client";

import { motion } from "framer-motion";
import { Donut } from "@/components/charts/Donut";
import { Glass, glassClass } from "@/components/ui/Glass";
import { useApp } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { formatKRW, formatPct, formatSignedKRW } from "@/lib/format";
import { spring } from "@/lib/motion";
import { FX } from "@/lib/stocks";
import { signedColor } from "@/lib/tone";

export function PortfolioView() {
  const { derived, tone } = useApp();
  const top = [...derived.holdings].sort((a, b) => b.weight - a.weight)[0];
  const usdWeight = derived.total === 0 ? 0 : (derived.usdValue / derived.total) * 100;
  const metrics = [
    { label: "총 수익률", value: formatPct(derived.unrealizedPct), color: signedColor(derived.unrealized, tone) },
    { label: "오늘 손익", value: formatSignedKRW(derived.dayPnl), color: signedColor(derived.dayPnl, tone) },
    { label: "현금 비중", value: derived.total === 0 ? "0%" : `${((derived.cash / derived.total) * 100).toFixed(1)}%`, color: "rgba(255,255,255,0.86)" },
    { label: "최대 종목", value: top ? `${top.stock.name} ${top.weight.toFixed(1)}%` : "—", color: "rgba(255,255,255,0.86)" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="lg:col-span-12">
        <h1 className="text-2xl font-medium tracking-tight">포트폴리오 분석</h1>
        <p className="mt-1 text-sm text-white/50">
          평가액 {formatKRW(derived.total)} · 적용 환율 {FX.toLocaleString("ko-KR")}원
        </p>
      </div>
      {metrics.map((metric) => (
        <Glass key={metric.label} className="p-5 lg:col-span-3">
          <p className="text-xs tracking-[0.14em] text-white/40">{metric.label}</p>
          <p className="mt-3 text-xl tabular-nums" style={{ color: metric.color }}>
            {metric.value}
          </p>
        </Glass>
      ))}
      <Glass className="p-6 lg:col-span-7">
        <h2 className="text-lg font-medium">종목 기여</h2>
        <div className="mt-4 space-y-3">
          {derived.holdings.length === 0 ? (
            <p className="text-sm text-white/50">보유 종목이 없습니다.</p>
          ) : (
            derived.holdings.map((row) => {
              const color = signedColor(row.dayPnl, tone);
              return (
                <div key={row.stock.id} className={cn(glassClass, "rounded-2xl p-4")}>
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <div className="text-sm">{row.stock.name}</div>
                      <div className="text-xs text-white/40 tabular-nums">
                        {row.shares.toLocaleString("ko-KR")}주 · 비중 {row.weight.toFixed(1)}%
                      </div>
                    </div>
                    <div className="text-right text-sm tabular-nums" style={{ color }}>
                      {formatSignedKRW(row.dayPnl)}
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 rounded-full bg-white/10">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: color }}
                      initial={false}
                      animate={{ width: `${Math.max(2, row.weight)}%` }}
                      transition={spring}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Glass>
      <div className="grid gap-4 lg:col-span-5">
        <Glass className="p-6">
          <h2 className="text-lg font-medium">업종과 현금</h2>
          <Donut slices={derived.sectors} />
        </Glass>
        <Glass className="grid grid-cols-2 gap-4 p-6">
          <div>
            <p className="text-xs text-white/40">달러 자산</p>
            <p className="mt-2 text-lg tabular-nums">{formatKRW(derived.usdValue)}</p>
            <p className="text-xs text-white/40 tabular-nums">{usdWeight.toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-xs text-white/40">원화 자산</p>
            <p className="mt-2 text-lg tabular-nums">{formatKRW(derived.krwValue)}</p>
            <p className="text-xs text-white/40 tabular-nums">{(100 - usdWeight).toFixed(1)}%</p>
          </div>
        </Glass>
      </div>
    </div>
  );
}
