import { Bar, sma, ema, rsi, macd, bollinger, atr, logReturns, std } from "./indicators";
import type { MacroItem } from "./data";

const clamp = (x: number, a = -100, b = 100) => Math.max(a, Math.min(b, x));
const last = <T,>(a: T[]) => a[a.length - 1];

export type Signal = { label: string; value: string; score: number; note: string };
export type Block = { score: number; signals: Signal[]; source: string };

export function technical(bars: Bar[]) {
  const close = bars.map((b) => b.close);
  const px = last(close);
  const s20 = sma(close, 20), s60 = sma(close, 60), s120 = sma(close, 120), s200 = sma(close, 200);
  const r = rsi(close), m = macd(close), bb = bollinger(close), a = atr(bars);
  const hi52 = Math.max(...close.slice(-252)), lo52 = Math.min(...close.slice(-252));
  const sig: Signal[] = [];

  const l20 = last(s20), l60 = last(s60), l120 = last(s120), l200 = last(s200);
  let trend = 0;
  if (l20 && px > l20) trend += 20; else trend -= 20;
  if (l60 && px > l60) trend += 20; else trend -= 20;
  if (l120 && px > l120) trend += 15; else trend -= 15;
  if (l200 && px > l200) trend += 15; else trend -= 15;
  if (l20 && l60 && l20 > l60) trend += 15; else trend -= 15;
  if (l60 && l120 && l60 > l120) trend += 15; else trend -= 15;
  sig.push({ label: "추세(이동평균 배열)", value: `20/60/120/200일선 ${[l20, l60, l120, l200].map((x) => (x ? Math.round(x).toLocaleString() : "-")).join(" / ")}`, score: trend, note: trend > 40 ? "정배열 상승추세" : trend < -40 ? "역배열 하락추세" : "방향성 혼조" });

  const rv = last(r) ?? 50;
  const rs = rv > 75 ? -50 : rv > 65 ? -15 : rv < 25 ? 50 : rv < 35 ? 20 : (rv - 50) * 1.2;
  sig.push({ label: "RSI(14)", value: rv.toFixed(1), score: rs, note: rv > 70 ? "과매수 구간" : rv < 30 ? "과매도 구간" : "중립" });

  const h = last(m.hist), hp = m.hist[m.hist.length - 2];
  const ms = clamp((h / px) * 4000) + (h > hp ? 20 : -20);
  sig.push({ label: "MACD", value: `히스토그램 ${h.toFixed(2)}`, score: clamp(ms), note: h > 0 ? (h > hp ? "상승 모멘텀 확대" : "상승 모멘텀 둔화") : h > hp ? "하락 모멘텀 완화" : "하락 모멘텀 확대" });

  const b = last(bb);
  if (b.upper && b.lower) {
    const pos = (px - b.lower) / (b.upper - b.lower);
    sig.push({ label: "볼린저밴드 위치", value: `${(pos * 100).toFixed(0)}%`, score: clamp((0.5 - pos) * 80), note: pos > 0.95 ? "상단 이탈, 단기 과열" : pos < 0.05 ? "하단 이탈, 단기 과매도" : "밴드 내" });
  }

  const posRange = (px - lo52) / (hi52 - lo52 || 1);
  sig.push({ label: "52주 범위 위치", value: `${(posRange * 100).toFixed(0)}% (저 ${Math.round(lo52).toLocaleString()} ~ 고 ${Math.round(hi52).toLocaleString()})`, score: clamp((posRange - 0.5) * 60), note: posRange > 0.9 ? "신고가 부근" : posRange < 0.2 ? "저점권" : "중간" });

  const v = bars.map((x) => x.volume);
  const v20 = v.slice(-20).reduce((x, y) => x + y, 0) / 20, v60 = v.slice(-60).reduce((x, y) => x + y, 0) / 60;
  const chg5 = px / close[close.length - 6] - 1;
  const vs = clamp((v20 / (v60 || 1) - 1) * 100) * Math.sign(chg5);
  sig.push({ label: "거래량 추세", value: `20일/60일 평균 ${(v20 / (v60 || 1)).toFixed(2)}배`, score: clamp(vs, -40, 40), note: v20 > v60 * 1.2 ? "거래량 증가" : v20 < v60 * 0.8 ? "거래량 감소" : "보통" });

  const score = clamp(sig.reduce((s, x) => s + x.score, 0) / sig.length);
  return {
    block: { score, signals: sig, source: "Yahoo Finance 일봉" } as Block,
    indicators: { px, rsi: rv, atr: a, hi52, lo52, s20: l20, s60: l60, s120: l120, s200: l200, macdHist: h, volAnnual: std(logReturns(close.slice(-60))) * Math.sqrt(252) },
    series: bars.slice(-250).map((b, k, arr) => {
      const i = bars.length - arr.length + k;
      return { date: b.date, close: b.close, s20: s20[i], s60: s60[i], s120: s120[i], bbU: bb[i].upper, bbL: bb[i].lower, rsi: r[i], macd: m.hist[i], volume: b.volume };
    }),
  };
}

type Fund = any;
export function fundamental(f: Fund): Block & { metrics: Record<string, number | string | null> } {
  const sig: Signal[] = [];
  const sd = f?.summaryDetail ?? {}, ks = f?.defaultKeyStatistics ?? {}, fd = f?.financialData ?? {};
  const g = (x: any) => (typeof x === "number" && isFinite(x) ? x : null);
  const per = g(sd.trailingPE), fpe = g(sd.forwardPE ?? ks.forwardPE), pbr = g(ks.priceToBook);
  const roe = g(fd.returnOnEquity), opm = g(fd.operatingMargins), pm = g(fd.profitMargins);
  const rg = g(fd.revenueGrowth), eg = g(fd.earningsGrowth), de = g(fd.debtToEquity), cr = g(fd.currentRatio);
  const div = g(sd.dividendYield), fcf = g(fd.freeCashflow);

  if (per !== null || fpe !== null) {
    const v = fpe ?? per!;
    sig.push({ label: fpe ? "선행 PER" : "PER", value: v.toFixed(1), score: v <= 0 ? -60 : clamp((20 - v) * 4, -60, 60), note: v < 0 ? "적자" : v < 12 ? "저평가 영역" : v > 30 ? "고평가 영역" : "적정 범위" });
  }
  if (pbr !== null) sig.push({ label: "PBR", value: pbr.toFixed(2), score: clamp((2 - pbr) * 25, -50, 50), note: pbr < 1 ? "자산가치 대비 할인" : pbr > 5 ? "높은 프리미엄" : "보통" });
  if (roe !== null) sig.push({ label: "ROE", value: `${(roe * 100).toFixed(1)}%`, score: clamp((roe * 100 - 10) * 5, -60, 60), note: roe > 0.15 ? "우수한 수익성" : roe < 0.05 ? "수익성 부진" : "보통" });
  if (opm !== null) sig.push({ label: "영업이익률", value: `${(opm * 100).toFixed(1)}%`, score: clamp((opm * 100 - 10) * 4, -60, 60), note: opm > 0.2 ? "높음" : opm < 0.05 ? "낮음" : "보통" });
  if (rg !== null) sig.push({ label: "매출 성장률(YoY)", value: `${(rg * 100).toFixed(1)}%`, score: clamp(rg * 100 * 4, -70, 70), note: rg > 0.15 ? "고성장" : rg < 0 ? "역성장" : "완만한 성장" });
  if (eg !== null) sig.push({ label: "이익 성장률(YoY)", value: `${(eg * 100).toFixed(1)}%`, score: clamp(eg * 100 * 2, -70, 70), note: eg > 0 ? "이익 증가" : "이익 감소" });
  if (de !== null) sig.push({ label: "부채비율", value: `${de.toFixed(0)}%`, score: clamp((100 - de) * 0.4, -50, 40), note: de > 200 ? "재무 부담 큼" : de < 60 ? "건전" : "보통" });
  if (cr !== null) sig.push({ label: "유동비율", value: cr.toFixed(2), score: clamp((cr - 1.2) * 40, -40, 30), note: cr < 1 ? "단기 유동성 주의" : "양호" });
  if (fcf !== null) sig.push({ label: "잉여현금흐름", value: Math.round(fcf).toLocaleString(), score: fcf > 0 ? 25 : -35, note: fcf > 0 ? "현금 창출" : "현금 소모" });

  const score = sig.length ? clamp(sig.reduce((s, x) => s + x.score, 0) / sig.length) : 0;
  return { score, signals: sig, source: "Yahoo Finance 재무 요약", metrics: { per, fpe, pbr, roe, opm, pm, rg, eg, de, cr, div, fcf, targetMean: g(fd.targetMeanPrice), recKey: fd.recommendationKey ?? null, analysts: g(fd.numberOfAnalystOpinions) } };
}

export function sentiment(f: Fund, px: number): Block {
  const sig: Signal[] = [];
  const fd = f?.financialData ?? {};
  if (typeof fd.targetMeanPrice === "number" && px) {
    const up = (fd.targetMeanPrice / px - 1) * 100;
    sig.push({ label: "애널리스트 평균 목표가", value: `${Math.round(fd.targetMeanPrice).toLocaleString()} (괴리 ${up.toFixed(1)}%)`, score: clamp(up * 3, -60, 60), note: up > 15 ? "상승여력 큼" : up < 0 ? "목표가 하회" : "제한적 상승여력" });
  }
  const rt = f?.recommendationTrend?.trend?.[0];
  if (rt) {
    const tot = rt.strongBuy + rt.buy + rt.hold + rt.sell + rt.strongSell;
    if (tot) {
      const sc = ((rt.strongBuy * 2 + rt.buy - rt.sell - rt.strongSell * 2) / tot) * 50;
      sig.push({ label: "투자의견 분포", value: `적극매수 ${rt.strongBuy} / 매수 ${rt.buy} / 보유 ${rt.hold} / 매도 ${rt.sell + rt.strongSell}`, score: clamp(sc), note: sc > 20 ? "매수 우세" : sc < -10 ? "매도 우세" : "중립" });
    }
  }
  return { score: sig.length ? clamp(sig.reduce((s, x) => s + x.score, 0) / sig.length) : 0, signals: sig, source: "Yahoo Finance 애널리스트 의견" };
}

export function macro(items: MacroItem[], symbol: string): Block {
  const by = (n: string) => items.find((i) => i.name === n);
  const kr = /\.(KS|KQ)$/.test(symbol);
  const sig: Signal[] = [];
  const idx = by(kr ? (symbol.endsWith(".KQ") ? "KOSDAQ" : "KOSPI") : "S&P500");
  if (idx?.chg1m != null) sig.push({ label: `${idx.name} 최근 1개월`, value: `${idx.chg1m.toFixed(1)}%`, score: clamp(idx.chg1m * 8, -60, 60), note: idx.chg1m > 0 ? "시장 강세" : "시장 약세" });
  const vix = by("VIX");
  if (vix?.price != null) sig.push({ label: "VIX(공포지수)", value: vix.price.toFixed(1), score: clamp((20 - vix.price) * 4, -60, 40), note: vix.price > 25 ? "불안 심리 확대" : vix.price < 15 ? "낙관 심리" : "보통" });
  const tnx = by("미 10년물 금리");
  if (tnx?.chg1m != null && tnx.price != null) sig.push({ label: "미 10년물 금리", value: `${tnx.price.toFixed(2)}% (1M ${tnx.chg1m.toFixed(1)}%)`, score: clamp(-tnx.chg1m * 2, -40, 40), note: tnx.chg1m > 3 ? "금리 상승 부담" : tnx.chg1m < -3 ? "금리 하락 우호" : "보합" });
  const fx = by("원/달러");
  if (kr && fx?.chg1m != null && fx.price != null) sig.push({ label: "원/달러 환율", value: `${fx.price.toFixed(0)}원 (1M ${fx.chg1m.toFixed(1)}%)`, score: clamp(-fx.chg1m * 8, -50, 50), note: fx.chg1m > 1 ? "원화 약세" : fx.chg1m < -1 ? "원화 강세" : "보합" });
  return { score: sig.length ? clamp(sig.reduce((s, x) => s + x.score, 0) / sig.length) : 0, signals: sig, source: "Yahoo Finance 거시 시세" };
}
