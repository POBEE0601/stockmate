import YahooFinance from "yahoo-finance2";
import type { Bar } from "./indicators";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yf: any = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export type MacroItem = { name: string; symbol: string; price: number | null; changePct: number | null; chg1m: number | null };

const MACRO: [string, string][] = [
  ["KOSPI", "^KS11"], ["KOSDAQ", "^KQ11"], ["S&P500", "^GSPC"], ["나스닥", "^IXIC"],
  ["VIX", "^VIX"], ["원/달러", "KRW=X"], ["미 10년물 금리", "^TNX"], ["WTI 유가", "CL=F"], ["금", "GC=F"],
];

// 한글 종목명 → 코드: 네이버 자동완성으로 조회 (야후 검색은 한글 검색어를 거부함)
async function krCodeByName(name: string): Promise<string | null> {
  try {
    const r = await fetch(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(name)}&target=stock`, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
    const t = await r.text();
    const m = t.match(/"code"\s*:\s*"(\d{6})"/) ?? t.match(/\b(\d{6})\b/);
    return m ? m[1] : null;
  } catch { return null; }
}

async function krSymbol(code: string): Promise<string | null> {
  for (const suf of [".KS", ".KQ"]) {
    try { const r = await yf.quote(code + suf); if (r?.regularMarketPrice) return code + suf; } catch {}
  }
  return null;
}

export async function resolveSymbol(input: string): Promise<string> {
  const q = input.trim();
  if (/[가-힣]/.test(q)) {
    const code = await krCodeByName(q);
    const sym = code ? await krSymbol(code) : null;
    if (sym) return sym;
    throw new Error(`'${q}' 종목을 찾지 못했습니다. 6자리 종목코드(예: 005930)로 입력해 보세요.`);
  }
  if (/^\d{6}$/.test(q)) {
    for (const suf of [".KS", ".KQ"]) {
      try { const r = await yf.quote(q + suf); if (r?.regularMarketPrice) return q + suf; } catch {}
    }
  }
  if (/^[A-Za-z0-9.\-^=]{1,12}$/.test(q)) {
    try { const r = await yf.quote(q.toUpperCase()); if (r?.regularMarketPrice) return q.toUpperCase(); } catch {}
  }
  let s: any;
  try { s = await yf.search(q, { quotesCount: 8, newsCount: 0 }); }
  catch { throw new Error(`'${input}' 검색에 실패했습니다. 영문 티커(예: AAPL)나 6자리 종목코드로 입력해 보세요.`); }
  const hit = (s.quotes ?? []).find((x: any) => x.quoteType === "EQUITY" || x.quoteType === "ETF");
  if (!hit) throw new Error(`종목을 찾을 수 없습니다: ${input}`);
  return hit.symbol;
}

export async function getHistory(symbol: string, years = 2): Promise<Bar[]> {
  const period1 = new Date(Date.now() - years * 365 * 864e5);
  const r = await yf.chart(symbol, { period1, interval: "1d" });
  return (r.quotes ?? [])
    .filter((x: any) => x.close != null && x.high != null && x.low != null)
    .map((x: any) => ({
      date: new Date(x.date).toISOString().slice(0, 10),
      open: x.open ?? x.close, high: x.high, low: x.low, close: x.close, volume: x.volume ?? 0,
    }));
}

export async function getFundamentals(symbol: string) {
  try {
    const r = await yf.quoteSummary(symbol, {
      modules: ["price", "summaryDetail", "defaultKeyStatistics", "financialData", "assetProfile", "recommendationTrend", "earningsTrend"],
    });
    return r;
  } catch { return null; }
}

export async function getNews(symbol: string, name?: string) {
  try {
    const s = await yf.search(symbol, { quotesCount: 0, newsCount: 10 });
    let news = s.news ?? [];
    if (news.length < 3 && name) {
      const s2 = await yf.search(name, { quotesCount: 0, newsCount: 10 });
      news = [...news, ...(s2.news ?? [])];
    }
    return news.slice(0, 10).map((n: any) => ({ title: n.title, publisher: n.publisher, time: n.providerPublishTime ? new Date(n.providerPublishTime).toISOString().slice(0, 10) : "" }));
  } catch { return []; }
}

export async function getMacro(): Promise<MacroItem[]> {
  const period1 = new Date(Date.now() - 45 * 864e5);
  return Promise.all(MACRO.map(async ([name, symbol]) => {
    try {
      const r = await yf.chart(symbol, { period1, interval: "1d" });
      const c: number[] = (r.quotes ?? []).map((x: any) => x.close).filter((x: any) => x != null);
      const last = c[c.length - 1], prev = c[c.length - 2], m = c[Math.max(0, c.length - 22)];
      return { name, symbol, price: last ?? null, changePct: prev ? (last / prev - 1) * 100 : null, chg1m: m ? (last / m - 1) * 100 : null };
    } catch { return { name, symbol, price: null, changePct: null, chg1m: null }; }
  }));
}
