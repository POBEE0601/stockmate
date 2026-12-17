export type Bar = { date: string; open: number; high: number; low: number; close: number; volume: number };

export const sma = (v: number[], n: number): (number | null)[] =>
  v.map((_, i) => (i + 1 < n ? null : v.slice(i + 1 - n, i + 1).reduce((a, b) => a + b, 0) / n));

export const ema = (v: number[], n: number): number[] => {
  const k = 2 / (n + 1);
  const out: number[] = [];
  v.forEach((x, i) => out.push(i === 0 ? x : x * k + out[i - 1] * (1 - k)));
  return out;
};

export function rsi(close: number[], n = 14): (number | null)[] {
  const out: (number | null)[] = Array(close.length).fill(null);
  let g = 0, l = 0;
  for (let i = 1; i < close.length; i++) {
    const d = close[i] - close[i - 1];
    const up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) {
      g += up; l += dn;
      if (i === n) { g /= n; l /= n; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    } else {
      g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
      out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
  }
  return out;
}

export function macd(close: number[]) {
  const e12 = ema(close, 12), e26 = ema(close, 26);
  const line = close.map((_, i) => e12[i] - e26[i]);
  const signal = ema(line, 9);
  return { line, signal, hist: line.map((x, i) => x - signal[i]) };
}

export function bollinger(close: number[], n = 20, k = 2) {
  const mid = sma(close, n);
  return close.map((_, i) => {
    const m = mid[i];
    if (m === null) return { mid: null, upper: null, lower: null };
    const sl = close.slice(i + 1 - n, i + 1);
    const sd = Math.sqrt(sl.reduce((a, b) => a + (b - m) ** 2, 0) / n);
    return { mid: m, upper: m + k * sd, lower: m - k * sd };
  });
}

export function atr(bars: Bar[], n = 14): number | null {
  if (bars.length <= n) return null;
  const tr = bars.slice(1).map((b, i) => Math.max(b.high - b.low, Math.abs(b.high - bars[i].close), Math.abs(b.low - bars[i].close)));
  return tr.slice(-n).reduce((a, b) => a + b, 0) / n;
}

export const logReturns = (close: number[]) => close.slice(1).map((c, i) => Math.log(c / close[i]));
export const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / (v.length || 1);
export const std = (v: number[]) => { const m = mean(v); return Math.sqrt(mean(v.map((x) => (x - m) ** 2))); };
