import { bridgeSeries, DATES, HISTORY, INTRA_LABELS } from "@/lib/series";
import { fxOf, getStock, livePct, quotePrice, STOCKS } from "@/lib/stocks";
import type { Derived, OrderInput, OrderResult, Position, RangeKey, Stock } from "@/lib/types";

export const INITIAL_CASH = 5_420_000;

export const INITIAL_POSITIONS: Position[] = [
  { stockId: "nvda", shares: 40, avgPrice: 142.8 },
  { stockId: "aapl", shares: 55, avgPrice: 186.5 },
  { stockId: "tsla", shares: 18, avgPrice: 255.4 },
  { stockId: "samsung", shares: 180, avgPrice: 71800 },
  { stockId: "hynix", shares: 28, avgPrice: 172000 },
];

export const INITIAL_WATCH = ["msft", "googl", "amzn", "naver", "lges", "avgo"];

export const SECTOR_COLOR: Record<string, string> = {
  반도체: "rgba(236,234,230,0.92)",
  플랫폼: "rgba(196,206,198,0.82)",
  모빌리티: "rgba(212,196,176,0.88)",
  에너지: "rgba(168,183,196,0.78)",
  바이오: "rgba(201,184,176,0.84)",
  현금: "rgba(255,255,255,0.32)",
};

function notional(stock: Stock, price: number, shares: number) {
  return price * shares * fxOf(stock);
}

export function derivePortfolio(positions: Position[], cash: number, tick: number): Derived {
  const quotes: Record<string, number> = {};
  const pct: Record<string, number> = {};
  for (const stock of STOCKS) {
    const price = quotePrice(stock, tick);
    quotes[stock.id] = price;
    pct[stock.id] = livePct(stock, price);
  }

  const holdings = positions
    .map((position) => {
      const stock = getStock(position.stockId);
      if (!stock) return null;
      const price = quotes[stock.id] ?? stock.price;
      const value = notional(stock, price, position.shares);
      const cost = notional(stock, position.avgPrice, position.shares);
      const dayPnl = notional(stock, price - (stock.price / (1 + stock.changePct / 100)), position.shares);
      const unrealized = value - cost;
      return {
        stock,
        shares: position.shares,
        avgPrice: position.avgPrice,
        price,
        value,
        cost,
        dayPnl,
        dayPct: pct[stock.id] ?? 0,
        unrealized,
        unrealizedPct: cost === 0 ? 0 : (unrealized / cost) * 100,
        weight: 0,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => b.value - a.value);

  const equity = holdings.reduce((sum, row) => sum + row.value, 0);
  const equityCost = holdings.reduce((sum, row) => sum + row.cost, 0);
  const dayPnl = holdings.reduce((sum, row) => sum + row.dayPnl, 0);
  const total = equity + cash;
  const unrealized = equity - equityCost;
  const prevTotal = total - dayPnl;

  for (const row of holdings) {
    row.weight = total === 0 ? 0 : (row.value / total) * 100;
  }

  const sectorMap = new Map<string, number>();
  for (const row of holdings) {
    sectorMap.set(row.stock.sector, (sectorMap.get(row.stock.sector) ?? 0) + row.value);
  }
  if (cash > 0) sectorMap.set("현금", (sectorMap.get("현금") ?? 0) + cash);
  const sectors = [...sectorMap.entries()]
    .map(([label, value]) => ({
      label,
      value,
      weight: total === 0 ? 0 : (value / total) * 100,
    }))
    .sort((a, b) => b.value - a.value);

  const usdValue = holdings
    .filter((row) => row.stock.currency === "USD")
    .reduce((sum, row) => sum + row.value, 0);
  const krwValue = total - usdValue;

  return {
    quotes,
    pct,
    total,
    cash,
    equity,
    equityCost,
    dayPnl,
    dayPct: prevTotal === 0 ? 0 : (dayPnl / prevTotal) * 100,
    unrealized,
    unrealizedPct: equityCost === 0 ? 0 : (unrealized / equityCost) * 100,
    holdings,
    sectors,
    usdValue,
    krwValue,
  };
}

export function portfolioSeries(
  positions: Position[],
  cash: number,
  range: RangeKey,
  quote: (id: string) => number,
) {
  const now = positions.reduce((sum, position) => {
    const stock = getStock(position.stockId);
    if (!stock) return sum;
    return sum + notional(stock, quote(position.stockId), position.shares);
  }, cash);

  if (range === "1D") {
    const previous = positions.reduce((sum, position) => {
      const stock = getStock(position.stockId);
      if (!stock) return sum;
      const close = stock.daily[stock.daily.length - 2] ?? stock.price;
      return sum + notional(stock, close, position.shares);
    }, cash);
    return {
      values: bridgeSeries(previous, now, 20261214),
      labels: INTRA_LABELS,
    };
  }

  const start =
    range === "1W" ? HISTORY - 5 : range === "1M" ? HISTORY - 21 : range === "1Y" ? HISTORY - 252 : 0;
  const values: number[] = [];
  const labels: string[] = [];
  for (let index = start; index < HISTORY; index += 1) {
    let total = cash;
    for (const position of positions) {
      const stock = getStock(position.stockId);
      if (!stock) continue;
      const price = index === HISTORY - 1 ? quote(position.stockId) : stock.daily[index];
      total += notional(stock, price, position.shares);
    }
    values.push(total);
    labels.push(DATES[index] ?? "");
  }
  if (values.length === 0) {
    values.push(now);
    labels.push(DATES[DATES.length - 1] ?? "");
  }
  return { values, labels };
}

export function executeOrder(
  state: { positions: Position[]; cash: number },
  input: OrderInput,
  quote: number,
  stock: Stock,
): { positions: Position[]; cash: number; result: OrderResult } {
  const keep = { positions: state.positions, cash: state.cash };
  if (stock.kind !== "equity") {
    return { ...keep, result: { ok: false, text: "지수는 모의 주문을 받지 않습니다." } };
  }
  const qty = Math.floor(input.qty);
  if (!Number.isFinite(qty) || qty < 1) {
    return { ...keep, result: { ok: false, text: "수량은 1주 이상이어야 합니다." } };
  }

  let fill = quote;
  if (input.orderType === "limit") {
    const limit = input.limitPrice;
    if (limit == null || !Number.isFinite(limit) || limit <= 0) {
      return { ...keep, result: { ok: false, text: "지정가를 확인해 주세요." } };
    }
    const marketable = input.side === "buy" ? limit + 1e-9 >= quote : limit - 1e-9 <= quote;
    if (!marketable) {
      return {
        ...keep,
        result: {
          ok: false,
          text: "지정가가 현재가에 닿지 않습니다. 이 데모는 즉시 체결만 받습니다.",
        },
      };
    }
    fill = quote;
  }

  const amount = Math.round(fill * qty * fxOf(stock));
  const existing = state.positions.find((position) => position.stockId === stock.id);

  if (input.side === "buy") {
    if (amount > state.cash) {
      return { ...keep, result: { ok: false, text: "주문 가능 금액이 부족합니다." } };
    }
    const positions = existing
      ? state.positions.map((position) => {
          if (position.stockId !== stock.id) return position;
          const shares = position.shares + qty;
          const avgPrice = (position.avgPrice * position.shares + fill * qty) / shares;
          return { ...position, shares, avgPrice };
        })
      : [...state.positions, { stockId: stock.id, shares: qty, avgPrice: fill }];
    return {
      positions,
      cash: state.cash - amount,
      result: { ok: true, text: `${stock.name} ${qty.toLocaleString("ko-KR")}주 모의 매수 체결` },
    };
  }

  if (!existing || existing.shares < qty) {
    return { ...keep, result: { ok: false, text: "보유 수량이 부족합니다." } };
  }
  const left = existing.shares - qty;
  const positions =
    left === 0
      ? state.positions.filter((position) => position.stockId !== stock.id)
      : state.positions.map((position) =>
          position.stockId === stock.id ? { ...position, shares: left } : position,
        );
  return {
    positions,
    cash: state.cash + amount,
    result: { ok: true, text: `${stock.name} ${qty.toLocaleString("ko-KR")}주 모의 매도 체결` },
  };
}
