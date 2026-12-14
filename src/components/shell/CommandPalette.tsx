"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { ChangeBadge } from "@/components/ui/ChangeBadge";
import { glassClass } from "@/components/ui/Glass";
import { Mark } from "@/components/ui/Mark";
import { useApp, useUi } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { presence } from "@/lib/motion";
import { getStock, INDICES, STOCKS } from "@/lib/stocks";

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useUi();

  return paletteOpen ? (
        <motion.div
          className="fixed inset-0 z-[60]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={presence}
          onClick={() => setPaletteOpen(false)}
        >
          <div className="absolute inset-0 bg-[#090A0F]/55 backdrop-blur-2xl" />
          <div className="relative mx-auto w-full max-w-xl px-4 pt-[12vh]">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="종목 검색"
              onClick={(event) => event.stopPropagation()}
              className={cn(glassClass, "overflow-hidden rounded-[28px]")}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={presence}
            >
              <PaletteBody />
            </motion.div>
          </div>
        </motion.div>
  ) : null;
}

function PaletteBody() {
  const { openStock, positions, watchIds, derived, tone } = useApp();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return STOCKS.filter((stock) =>
        `${stock.name} ${stock.nameEn} ${stock.ticker} ${stock.sector}`.toLowerCase().includes(q),
      ).map((stock) => stock.id);
    }
    const held = positions.map((position) => position.stockId);
    const extra = INDICES.map((stock) => stock.id);
    return [...new Set([...held, ...watchIds, ...extra])];
  }, [query, positions, watchIds]);

  const safe = items.length === 0 ? 0 : Math.min(active, items.length - 1);

  return (
    <>
              <div className="flex items-center gap-3 border-b border-white/10 px-4">
                <Search size={16} className="text-white/45" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setActive((index) => Math.min(items.length - 1, index + 1));
                    }
                    if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActive((index) => Math.max(0, index - 1));
                    }
                    if (event.key === "Enter" && items[safe]) {
                      event.preventDefault();
                      openStock(items[safe]);
                    }
                  }}
                  placeholder="종목, 티커, 지수"
                  className="h-14 w-full bg-transparent text-base outline-none placeholder:text-white/30"
                />
              </div>
              <ul className="max-h-[360px] overflow-y-auto p-2">
                {items.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-white/45">해당하는 종목이 없습니다.</li>
                ) : (
                  items.map((id, index) => {
                    const stock = getStock(id);
                    if (!stock) return null;
                    const price = derived.quotes[id] ?? stock.price;
                    const pct = derived.pct[id] ?? stock.changePct;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActive(index)}
                          onClick={() => openStock(id)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left",
                            index === safe && "bg-white/[0.08]",
                          )}
                        >
                          <Mark label={stock.mark} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{stock.name}</span>
                            <span className="text-xs text-white/40">
                              {stock.ticker} · {stock.sector}
                            </span>
                          </span>
                          <span className="text-sm tabular-nums">{formatPrice(stock.currency, price)}</span>
                          <ChangeBadge pct={pct} tone={tone} />
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
    </>
  );
}
