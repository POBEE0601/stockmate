"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Minus, Plus, Star, X } from "lucide-react";
import { PriceChart } from "@/components/charts/PriceChart";
import { DropletTabs } from "@/components/ui/DropletTabs";
import { glassClass } from "@/components/ui/Glass";
import { Mark } from "@/components/ui/Mark";
import { ChangeBadge } from "@/components/ui/ChangeBadge";
import { useApp, useUi } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { formatKRW, formatMultiple, formatPrice, formatVolume } from "@/lib/format";
import { presence, spring } from "@/lib/motion";
import { detailCandles } from "@/lib/series";
import { fxOf, getStock } from "@/lib/stocks";
import { withAlpha } from "@/lib/tone";
import type { DetailRange, OrderType, Side } from "@/lib/types";

const RANGES: { id: DetailRange; label: string }[] = [
  { id: "1D", label: "1D" },
  { id: "1M", label: "1M" },
  { id: "3M", label: "3M" },
  { id: "1Y", label: "1Y" },
];

const overlayMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
};

const panelMotion = {
  initial: { opacity: 0, y: 28, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
};

export function StockDetail() {
  const { activeId, closeStock } = useUi();
  const stock = activeId ? getStock(activeId) : undefined;

  return stock ? (
        <motion.div
          key="detail"
          className="fixed inset-0 z-50"
          onClick={closeStock}
          {...overlayMotion}
          transition={presence}
        >
          <div className="absolute inset-0 bg-[#090A0F]/60 backdrop-blur-2xl" />
          <div className="relative flex h-full items-end justify-center p-3 sm:items-center sm:p-6">
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="stock-detail-title"
              onClick={(event) => event.stopPropagation()}
              className={cn(
                glassClass,
                "max-h-[min(880px,calc(100vh-1.5rem))] w-full max-w-5xl overflow-y-auto p-5 sm:p-7",
              )}
              {...panelMotion}
              transition={presence}
            >
              <DetailBody key={stock.id} stockId={stock.id} />
            </motion.div>
          </div>
        </motion.div>
  ) : null;
}

function DetailBody({ stockId }: { stockId: string }) {
  const { closeStock, derived, tone, colors, watchIds, toggleWatch } = useApp();
  const stock = getStock(stockId);
  const [range, setRange] = useState<DetailRange>("3M");
  const [mode, setMode] = useState<"candle" | "line">("candle");
  const price = derived.quotes[stockId] ?? stock?.price ?? 0;
  const pct = derived.pct[stockId] ?? 0;
  const candles = useMemo(() => {
    if (!stock) return [];
    return detailCandles({
      range,
      quote: price,
      intraday: stock.intraday,
      candles: stock.candles,
      volume: stock.volume,
    });
  }, [stock, range, price]);

  if (!stock) return null;
  const watched = watchIds.includes(stock.id);
  const span = stock.high52 - stock.low52 || 1;
  const gauge = Math.min(100, Math.max(0, ((price - stock.low52) / span) * 100));
  const dayHigh = Math.max(...stock.intraday, price);
  const dayLow = Math.min(...stock.intraday, price);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.45fr_0.85fr]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Mark label={stock.mark} />
            <div>
              <h2 id="stock-detail-title" className="text-xl font-medium tracking-tight">
                {stock.name}
              </h2>
              <p className="text-sm text-white/45">
                {stock.ticker} · {stock.exchange}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {stock.kind === "equity" ? (
              <motion.button
                type="button"
                aria-pressed={watched}
                aria-label={watched ? "관심종목에서 빼기" : "관심종목에 넣기"}
                whileTap={{ scale: 0.97 }}
                transition={spring}
                onClick={() => toggleWatch(stock.id)}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white/80"
              >
                <Star size={16} strokeWidth={1.6} className={watched ? "fill-current" : ""} />
              </motion.button>
            ) : null}
            <motion.button
              type="button"
              aria-label="닫기"
              whileTap={{ scale: 0.97 }}
              transition={spring}
              onClick={closeStock}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/15"
            >
              <X size={16} />
            </motion.button>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <p className="text-4xl font-medium tracking-tight tabular-nums">{formatPrice(stock.currency, price)}</p>
          <ChangeBadge pct={pct} tone={tone} />
        </div>
        <p className="mt-3 max-w-xl text-sm leading-6 text-white/60">{stock.summary}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <DropletTabs
            layoutId="detail-mode"
            label="차트 종류"
            value={mode}
            options={[
              { id: "candle", label: "캔들" },
              { id: "line", label: "라인" },
            ]}
            onChange={setMode}
          />
          <DropletTabs layoutId="detail-range" label="상세 기간" value={range} options={RANGES} onChange={setRange} />
        </div>
        <div className="mt-3">
          <PriceChart
            candles={candles}
            mode={mode}
            currency={stock.currency}
            market={stock.market}
            up={colors.up}
            down={colors.down}
          />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-xs text-white/45">
          <span className="tabular-nums">시가 {formatPrice(stock.currency, stock.intraday[0] ?? price)}</span>
          <span className="tabular-nums">고가 {formatPrice(stock.currency, dayHigh)}</span>
          <span className="tabular-nums">저가 {formatPrice(stock.currency, dayLow)}</span>
        </div>
      </div>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {stock.per != null ? <Metric label="PER" value={formatMultiple(stock.per)} /> : null}
          {stock.pbr != null ? <Metric label="PBR" value={formatMultiple(stock.pbr)} /> : null}
          {stock.marketCap ? <Metric label="시가총액" value={stock.marketCap} /> : null}
          {stock.volume > 0 ? <Metric label="거래량" value={formatVolume(stock.volume, stock.market)} /> : null}
        </div>
        <div className={cn(glassClass, "rounded-2xl p-4")}>
          <div className="flex items-center justify-between text-xs text-white/45">
            <span>52주 범위</span>
            <span className="tabular-nums">{gauge.toFixed(0)}%</span>
          </div>
          <div className="relative mt-4 h-1.5 rounded-full bg-white/10">
            <motion.span
              className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-white/50 bg-white"
              initial={false}
              animate={{ left: `calc(${gauge}% - 7px)` }}
              transition={spring}
            />
          </div>
          <div className="mt-3 flex justify-between text-xs text-white/45 tabular-nums">
            <span>{formatPrice(stock.currency, stock.low52)}</span>
            <span>{formatPrice(stock.currency, stock.high52)}</span>
          </div>
        </div>
        {stock.kind === "equity" ? <OrderTicket stockId={stock.id} /> : (
          <p className="text-sm leading-6 text-white/50">지수는 시세와 범위만 보여 주고, 모의 주문은 받지 않습니다.</p>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.04] px-3 py-3 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
      <div className="text-[11px] tracking-[0.14em] text-white/40">{label}</div>
      <div className="mt-1 text-lg tabular-nums">{value}</div>
    </div>
  );
}

function OrderTicket({ stockId }: { stockId: string }) {
  const { placeOrder, derived, colors, positions } = useApp();
  const stock = getStock(stockId);
  const [side, setSide] = useState<Side>("buy");
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [qtyText, setQtyText] = useState("1");
  const [limitText, setLimitText] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  if (!stock) return null;

  const quote = derived.quotes[stock.id] ?? stock.price;
  const qty = Math.floor(Number(qtyText));
  const limit = Number(limitText);
  const fill = orderType === "market" ? quote : Number.isFinite(limit) ? limit : quote;
  const amount = Number.isFinite(qty) && qty > 0 ? Math.round(fill * qty * fxOf(stock)) : 0;
  const held = positions.find((position) => position.stockId === stock.id)?.shares ?? 0;
  const tint = side === "buy" ? colors.up : colors.down;

  function submit() {
    const result = placeOrder({
      stockId: stock!.id,
      side,
      qty,
      orderType,
      limitPrice: orderType === "limit" ? limit : undefined,
    });
    setMessage(result);
  }

  return (
    <form
      className={cn(glassClass, "rounded-[24px] p-4")}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">모의 주문</p>
        <p className="text-xs text-white/45 tabular-nums">보유 {held.toLocaleString("ko-KR")}주</p>
      </div>
      <div className="mt-3">
        <DropletTabs
          layoutId="order-side"
          label="매수 매도"
          value={side}
          options={[
            { id: "buy", label: "매수" },
            { id: "sell", label: "매도" },
          ]}
          onChange={setSide}
        />
      </div>
      <div className="mt-3">
        <DropletTabs
          layoutId="order-type"
          label="주문 유형"
          value={orderType}
          options={[
            { id: "market", label: "시장가" },
            { id: "limit", label: "지정가" },
          ]}
          onChange={setOrderType}
        />
      </div>
      <label className="mt-4 block text-xs text-white/45">
        수량
        <div className="mt-1 flex items-center gap-2">
          <motion.button
            type="button"
            aria-label="수량 줄이기"
            whileTap={{ scale: 0.97 }}
            transition={spring}
            onClick={() => setQtyText(String(Math.max(1, (Number.isFinite(qty) ? qty : 1) - 1)))}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15"
          >
            <Minus size={14} />
          </motion.button>
          <input
            inputMode="numeric"
            value={qtyText}
            onChange={(event) => setQtyText(event.target.value.replace(/[^\d]/g, ""))}
            className="h-10 w-full rounded-2xl border border-white/15 bg-white/[0.05] px-3 text-center tabular-nums shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] outline-none"
          />
          <motion.button
            type="button"
            aria-label="수량 늘리기"
            whileTap={{ scale: 0.97 }}
            transition={spring}
            onClick={() => setQtyText(String((Number.isFinite(qty) ? qty : 0) + 1))}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15"
          >
            <Plus size={14} />
          </motion.button>
        </div>
      </label>
      {orderType === "limit" ? (
        <label className="mt-3 block text-xs text-white/45">
          지정가
          <input
            inputMode="decimal"
            value={limitText}
            placeholder={String(quote)}
            onChange={(event) => setLimitText(event.target.value.replace(/[^\d.]/g, ""))}
            className="mt-1 h-10 w-full rounded-2xl border border-white/15 bg-white/[0.05] px-3 tabular-nums shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] outline-none"
          />
        </label>
      ) : null}
      <div className="mt-4 flex items-baseline justify-between text-sm">
        <span className="text-white/45">예상 금액</span>
        <span className="tabular-nums">{formatKRW(amount)}</span>
      </div>
      {stock.currency === "USD" && qty > 0 ? (
        <p className="mt-1 text-right text-xs text-white/40 tabular-nums">
          {formatPrice("USD", fill * qty)} · 환율 반영
        </p>
      ) : null}
      <p className="mt-1 text-right text-xs text-white/40 tabular-nums">주문가능 {formatKRW(derived.cash)}</p>
      <motion.button
        type="submit"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={spring}
        className="mt-4 w-full rounded-full border border-white/15 py-3 text-sm text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
        style={{ background: withAlpha(tint, 0.18) }}
      >
        {side === "buy" ? "모의 매수" : "모의 매도"}
      </motion.button>
      <p className="mt-2 text-center text-[11px] text-white/35">수수료·세금 없는 모의 체결입니다.</p>
      {message ? (
        <p aria-live="polite" className="mt-2 text-center text-sm text-white/75">
          {message.text}
        </p>
      ) : null}
    </form>
  );
}
