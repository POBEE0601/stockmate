"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { useMemo } from "react";
import { Sparkline } from "@/components/charts/Sparkline";
import { ChangeBadge } from "@/components/ui/ChangeBadge";
import { glassClass } from "@/components/ui/Glass";
import { Mark } from "@/components/ui/Mark";
import { useApp } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { formatKRW, formatPrice, formatSignedKRW } from "@/lib/format";
import { spring } from "@/lib/motion";
import { signedColor } from "@/lib/tone";
import { getStock } from "@/lib/stocks";

export function StockCard({
  stockId,
  mode,
}: {
  stockId: string;
  mode: "holding" | "watch";
}) {
  const { derived, openStock, tone, watchIds, toggleWatch } = useApp();
  const stock = getStock(stockId);
  const holding = derived.holdings.find((row) => row.stock.id === stockId);
  const price = derived.quotes[stockId] ?? stock?.price ?? 0;
  const pct = derived.pct[stockId] ?? stock?.changePct ?? 0;
  const color = signedColor(pct, tone);
  const spark = useMemo(() => {
    if (!stock) return [];
    const next = stock.daily.slice(-32);
    next[next.length - 1] = price;
    return next;
  }, [stock, price]);

  if (!stock) return null;
  const watched = watchIds.includes(stock.id);

  return (
    <motion.div
      whileHover={{ y: -3, scale: 1.01 }}
      whileTap={{ scale: 0.985 }}
      transition={spring}
      className={cn(glassClass, "w-full p-4 text-left")}
    >
      <button
        type="button"
        aria-label={`${stock.name} 상세`}
        onClick={() => openStock(stock.id)}
        className="absolute inset-0 z-0 rounded-[28px]"
      />
      <div className="pointer-events-none relative z-10">
      <div className="flex items-start gap-3">
        <Mark label={stock.mark} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm">{stock.name}</div>
          <div className="text-xs text-white/45">{stock.ticker}</div>
        </div>
        {mode === "watch" ? (
          <button
            type="button"
            aria-pressed={watched}
            aria-label={watched ? "관심종목에서 빼기" : "관심종목에 넣기"}
            onClick={() => toggleWatch(stock.id)}
            className="pointer-events-auto grid h-8 w-8 place-items-center rounded-full text-white/75"
          >
            <Star size={15} strokeWidth={1.6} className={watched ? "fill-current" : ""} />
          </button>
        ) : (
          <ChangeBadge pct={pct} tone={tone} />
        )}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xl tabular-nums">{formatPrice(stock.currency, price)}</div>
          {mode === "holding" && holding ? (
            <div className="mt-1 text-xs text-white/45 tabular-nums">
              {holding.shares.toLocaleString("ko-KR")}주 · {formatKRW(holding.value)}
            </div>
          ) : (
            <div className="mt-1">
              <ChangeBadge pct={pct} tone={tone} />
            </div>
          )}
          {mode === "holding" && holding ? (
            <div className="mt-1 text-xs tabular-nums" style={{ color: signedColor(holding.unrealized, tone) }}>
              평가손익 {formatSignedKRW(holding.unrealized)}
            </div>
          ) : null}
        </div>
        <Sparkline values={spark} color={color} />
      </div>
      </div>
    </motion.div>
  );
}
