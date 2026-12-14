"use client";

import { motion } from "framer-motion";
import { StockCard } from "@/components/stocks/StockCard";
import { Glass } from "@/components/ui/Glass";
import { useApp } from "@/context/AppState";
import { spring } from "@/lib/motion";
import { EQUITIES } from "@/lib/stocks";

export function WatchlistView() {
  const { watchIds, setPaletteOpen, openStock } = useApp();
  const rest = EQUITIES.filter((stock) => !watchIds.includes(stock.id)).slice(0, 6);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">관심종목</h1>
          <p className="mt-1 text-sm text-white/50">카드의 별은 목록만 바꾸고, 카드 본체는 상세로 엽니다.</p>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={spring}
          onClick={() => setPaletteOpen(true)}
          className="rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
        >
          종목 찾기
        </motion.button>
      </div>
      {watchIds.length === 0 ? (
        <Glass className="p-8 text-sm text-white/55">관심 종목이 비어 있습니다.</Glass>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {watchIds.map((id) => (
            <StockCard key={id} stockId={id} mode="watch" />
          ))}
        </div>
      )}
      <h2 className="mb-3 mt-10 text-lg font-medium">더 볼 종목</h2>
      <div className="grid gap-3">
        {rest.map((stock) => (
          <button
            key={stock.id}
            type="button"
            onClick={() => openStock(stock.id)}
            className="flex items-center justify-between rounded-[24px] border border-white/15 bg-white/[0.05] px-4 py-3 text-left shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] backdrop-blur-2xl"
          >
            <span>
              <span className="block text-sm">{stock.name}</span>
              <span className="text-xs text-white/40">{stock.ticker} · {stock.sector}</span>
            </span>
            <span className="text-xs text-white/45">상세</span>
          </button>
        ))}
      </div>
    </div>
  );
}
