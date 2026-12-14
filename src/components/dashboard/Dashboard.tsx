"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MorphArea } from "@/components/charts/MorphArea";
import { Donut } from "@/components/charts/Donut";
import { Sparkline } from "@/components/charts/Sparkline";
import { StockCard } from "@/components/stocks/StockCard";
import { ChangeBadge } from "@/components/ui/ChangeBadge";
import { DropletTabs } from "@/components/ui/DropletTabs";
import { Glass, glassClass } from "@/components/ui/Glass";
import { Mark } from "@/components/ui/Mark";
import { useApp } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { formatKRW, formatPrice, formatSignedKRW } from "@/lib/format";
import { spring } from "@/lib/motion";
import { portfolioSeries, SECTOR_COLOR } from "@/lib/portfolio";
import { INDICES } from "@/lib/stocks";
import { signedColor, withAlpha } from "@/lib/tone";
import type { RangeKey } from "@/lib/types";

const RANGES: { id: RangeKey; label: string }[] = [
  { id: "1D", label: "1D" },
  { id: "1W", label: "1W" },
  { id: "1M", label: "1M" },
  { id: "1Y", label: "1Y" },
  { id: "ALL", label: "ALL" },
];

export function Dashboard() {
  const { derived, positions, cash, tone, colors, openStock, watchIds, tick } = useApp();
  const [range, setRange] = useState<RangeKey>("1D");
  const series = useMemo(
    () => portfolioSeries(positions, cash, range, (id) => derived.quotes[id] ?? 0),
    [positions, cash, range, derived.quotes],
  );
  const first = series.values[0] ?? derived.total;
  const last = series.values[series.values.length - 1] ?? derived.total;
  const delta = last - first;
  const deltaPct = first === 0 ? 0 : (delta / first) * 100;
  const periodColor = signedColor(delta, tone);
  const dayColor = signedColor(derived.dayPnl, tone);
  const leader = [...derived.holdings].sort((a, b) => b.dayPnl - a.dayPnl)[0];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <h1 className="sr-only">자산 대시보드</h1>
      <section className={cn(glassClass, "min-h-[340px] p-6 sm:p-7 lg:col-span-5")}>
        <motion.div
          key={tick}
          aria-hidden
          className="pointer-events-none absolute -left-8 -top-16 h-56 w-56 rounded-full blur-3xl"
          style={{ background: withAlpha(dayColor.startsWith("#") ? dayColor : colors.up, 0.55) }}
          initial={{ opacity: 0.45 }}
          animate={{ opacity: 0.16 }}
          transition={spring}
        />
        <div className="relative flex h-full flex-col">
          <p className="text-xs tracking-[0.16em] text-white/45">총 평가자산</p>
          <p className="mt-3 text-[clamp(2rem,4vw,3.15rem)] font-medium leading-none tracking-tight tabular-nums">
            {formatKRW(derived.total)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm tabular-nums" style={{ color: dayColor }}>
              오늘 {formatSignedKRW(derived.dayPnl)}
            </span>
            <ChangeBadge pct={derived.dayPct} tone={tone} />
          </div>
          <p className="mt-3 text-sm text-white/55 tabular-nums">
            평가손익{" "}
            <span style={{ color: signedColor(derived.unrealized, tone) }}>
              {formatSignedKRW(derived.unrealized)} · {derived.unrealizedPct.toFixed(2)}%
            </span>
          </p>
          <div className="mt-auto flex flex-wrap gap-2 pt-8">
            <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-white/70 tabular-nums shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
              주문가능 {formatKRW(derived.cash)}
            </span>
            {leader ? (
              <span className="rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs text-white/70 tabular-nums shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
                오늘 기여 {leader.stock.name} {formatSignedKRW(leader.dayPnl)}
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <section className={cn(glassClass, "min-h-[340px] p-6 sm:p-7 lg:col-span-7")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs tracking-[0.16em] text-white/45">평가자산 추이</p>
            <div className="mt-2 flex items-center gap-2">
              <p className="text-2xl tabular-nums" style={{ color: periodColor }}>
                {formatSignedKRW(delta)}
              </p>
              <ChangeBadge pct={deltaPct} tone={tone} />
            </div>
          </div>
          <DropletTabs layoutId="dash-range" label="차트 기간" value={range} options={RANGES} onChange={setRange} />
        </div>
        <div className="mt-2">
          <MorphArea values={series.values} labels={series.labels} color={periodColor} formatValue={formatKRW} />
        </div>
        <p className="text-xs text-white/35">시작 시점 대비 · 보유 수량과 현금 기준 · 데모 시계열</p>
      </section>

      <div className="grid grid-cols-2 gap-4 lg:col-span-12 lg:grid-cols-4">
        {INDICES.map((stock) => {
          const price = derived.quotes[stock.id] ?? stock.price;
          const pct = derived.pct[stock.id] ?? stock.changePct;
          const spark = stock.daily.slice(-32);
          spark[spark.length - 1] = price;
          return (
            <motion.button
              key={stock.id}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.985 }}
              transition={spring}
              onClick={() => openStock(stock.id)}
              className={cn(glassClass, "p-4 text-left")}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mark label={stock.mark} />
                  <div>
                    <div className="text-sm">{stock.name}</div>
                    <div className="text-xs text-white/40">{stock.ticker}</div>
                  </div>
                </div>
                <ChangeBadge pct={pct} tone={tone} />
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div className="text-lg tabular-nums">{formatPrice(stock.currency, price)}</div>
                <Sparkline values={spark} color={signedColor(pct, tone)} />
              </div>
            </motion.button>
          );
        })}
      </div>

      <section className="lg:col-span-8">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-medium">보유 종목</h2>
          <span className="text-xs text-white/40 tabular-nums">{derived.holdings.length}개</span>
        </div>
        {derived.holdings.length === 0 ? (
          <Glass className="p-8 text-sm text-white/55">보유 종목이 없습니다. 종목 상세에서 모의 매수할 수 있습니다.</Glass>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {derived.holdings.map((row) => (
              <StockCard key={row.stock.id} stockId={row.stock.id} mode="holding" />
            ))}
          </div>
        )}
      </section>

      <Glass className="p-6 lg:col-span-4">
        <h2 className="text-lg font-medium">섹터 비중</h2>
        <Donut slices={derived.sectors} />
        <ul className="mt-2 space-y-2">
          {derived.sectors.map((sector) => (
            <li key={sector.label} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: SECTOR_COLOR[sector.label] ?? "rgba(255,255,255,0.5)" }}
                />
                {sector.label}
              </span>
              <span className="tabular-nums text-white/70">{sector.weight.toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </Glass>

      <section className="lg:col-span-12">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-medium">관심 종목</h2>
          <span className="text-xs text-white/40 tabular-nums">{watchIds.length}개</span>
        </div>
        {watchIds.length === 0 ? (
          <Glass className="p-8 text-sm text-white/55">관심 종목이 없습니다. 검색에서 담을 수 있습니다.</Glass>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {watchIds.map((id) => (
              <StockCard key={id} stockId={id} mode="watch" />
            ))}
          </div>
        )}
      </section>
      <p className="lg:col-span-12 text-xs text-white/35">
        시세, 차트, 재무 수치는 2026년 12월 14일 기준 데모 데이터입니다. 환율은 1달러 = 1,382.50원으로 고정했습니다.
      </p>
    </div>
  );
}
