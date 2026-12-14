export type Currency = "USD" | "KRW" | "PTS";
export type Market = "US" | "KR" | "INDEX";
export type ViewId = "dashboard" | "watchlist" | "portfolio" | "briefing";
export type RangeKey = "1D" | "1W" | "1M" | "1Y" | "ALL";
export type DetailRange = "1D" | "1M" | "3M" | "1Y";
export type Side = "buy" | "sell";
export type OrderType = "market" | "limit";

export type Candle = {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
};

export type Stock = {
  id: string;
  ticker: string;
  name: string;
  nameEn: string;
  mark: string;
  market: Market;
  exchange: string;
  currency: Currency;
  kind: "equity" | "index";
  sector: string;
  price: number;
  changePct: number;
  per: number | null;
  pbr: number | null;
  marketCap: string | null;
  high52: number;
  low52: number;
  volume: number;
  summary: string;
  seed: number;
  daily: number[];
  candles: Candle[];
  intraday: number[];
};

export type Position = {
  stockId: string;
  shares: number;
  avgPrice: number;
};

export type OrderInput = {
  stockId: string;
  side: Side;
  qty: number;
  orderType: OrderType;
  limitPrice?: number;
};

export type OrderResult = {
  ok: boolean;
  text: string;
};

export type Holding = {
  stock: Stock;
  shares: number;
  avgPrice: number;
  price: number;
  value: number;
  cost: number;
  dayPnl: number;
  dayPct: number;
  unrealized: number;
  unrealizedPct: number;
  weight: number;
};

export type SectorSlice = {
  label: string;
  value: number;
  weight: number;
};

export type Derived = {
  quotes: Record<string, number>;
  pct: Record<string, number>;
  total: number;
  cash: number;
  equity: number;
  equityCost: number;
  dayPnl: number;
  dayPct: number;
  unrealized: number;
  unrealizedPct: number;
  holdings: Holding[];
  sectors: SectorSlice[];
  usdValue: number;
  krwValue: number;
};
