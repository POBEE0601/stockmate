import { logReturns, mean, std } from "./indicators";

// 시드 고정 난수(재현성)
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export type Forecast = {
  horizonDays: number;
  fan: { day: number; p10: number; p25: number; p50: number; p75: number; p90: number }[];
  targets: Record<string, { p10: number; p50: number; p90: number; probUp: number; probDown: number }>;
  scenarios: { key: "bull" | "base" | "bear"; prob: number; median: number }[];
  annualDrift: number; annualVol: number;
  assumptions: string[];
};

/**
 * 부트스트랩 몬테카를로. 과거 일간 수익률만 다시 뽑는다.
 * 평균은 0 쪽으로 70% 줄인다. 이 비율은 검증 전 가정이며, 종합 점수는 경로에 더하지 않는다.
 */
export function monteCarlo(close: number[], horizon = 60, paths = 4000): Forecast {
  const r = logReturns(close.slice(-504));
  const mu = mean(r), sd = std(r);
  const hist = mu * 252;
  const shrink = 0.3;
  const annualDrift = hist * shrink;
  const dailyAdj = annualDrift / 252 - mu;
  const rand = rng(42 + close.length);
  const px0 = close[close.length - 1];
  const mat: number[][] = Array.from({ length: horizon + 1 }, () => []);
  for (let p = 0; p < paths; p++) {
    let lp = 0;
    mat[0].push(px0);
    for (let d = 1; d <= horizon; d++) {
      lp += r[Math.floor(rand() * r.length)] + dailyAdj;
      mat[d].push(px0 * Math.exp(lp));
    }
  }
  const q = (a: number[], p: number) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  const sorted = mat.map((a) => [...a].sort((x, y) => x - y));
  const fan = sorted.map((a, day) => ({ day, p10: q(a, 0.1), p25: q(a, 0.25), p50: q(a, 0.5), p75: q(a, 0.75), p90: q(a, 0.9) }));
  const targets: Forecast["targets"] = {};
  for (const [label, d] of [["1주", 5], ["1개월", 21], ["3개월", 60]] as const) {
    if (d > horizon) continue;
    const a = sorted[d];
    targets[label] = { p10: q(a, 0.1), p50: q(a, 0.5), p90: q(a, 0.9), probUp: a.filter((x) => x > px0).length / a.length, probDown: a.filter((x) => x < px0).length / a.length };
  }
  const fin = mat[horizon];
  const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : px0; };
  const bull = fin.filter((x) => x > px0 * 1.08), bear = fin.filter((x) => x < px0 * 0.92), base = fin.filter((x) => x >= px0 * 0.92 && x <= px0 * 1.08);
  const scenarios: Forecast["scenarios"] = [
    { key: "bull", prob: bull.length / fin.length, median: med(bull) },
    { key: "base", prob: base.length / fin.length, median: med(base) },
    { key: "bear", prob: bear.length / fin.length, median: med(bear) },
  ];
  return {
    horizonDays: horizon, fan, targets, scenarios, annualDrift, annualVol: sd * Math.sqrt(252),
    assumptions: [
      "가격 경로는 최근 약 2년 일간 수익률을 4,000번 다시 뽑은 분포입니다.",
      "과거 평균 수익률은 0 쪽으로 70% 줄였습니다. 이 70%는 과거 데이터로 맞춘 값이 아닙니다.",
      "종합 점수는 이 경로에 더하지 않습니다.",
      "3개월 +8%와 -8%로 나눈 구간도 검증 전 가정입니다.",
    ],
  };
}
