import type { Candle, DetailRange } from "@/lib/types";

export const HISTORY = 520;
export const INTRADAY = 79;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tradingDates(length: number, endIso = "2026-12-14") {
  const [year, month, day] = endIso.split("-").map(Number);
  const cursor = new Date(Date.UTC(year, month - 1, day));
  const dates: string[] = [];
  while (dates.length < length) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return dates.reverse();
}

export function intradayLabels(count: number) {
  const labels: string[] = [];
  let mins = 9 * 60;
  for (let i = 0; i < count; i += 1) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    labels.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    mins += 5;
  }
  return labels;
}

export const DATES = tradingDates(HISTORY);
export const INTRA_LABELS = intradayLabels(INTRADAY);

export function makeCloses(
  seed: number,
  length: number,
  endPrice: number,
  drift: number,
  vol: number,
) {
  const rand = mulberry32(seed);
  const log = [0];
  for (let i = 1; i < length; i += 1) {
    log.push(log[i - 1] + drift + (rand() * 2 - 1) * vol);
  }
  const raw = log.map((value) => Math.exp(value));
  const scale = endPrice / raw[raw.length - 1];
  return raw.map((value) => value * scale);
}

export function toCandles(
  closes: number[],
  dates: string[],
  seed: number,
  volumeBase: number,
) {
  const rand = mulberry32(seed);
  return closes.map((close, index) => {
    const open = index === 0 ? close * (1 + (rand() - 0.5) * 0.008) : closes[index - 1];
    const body = Math.abs(close - open);
    const high =
      Math.max(open, close) + body * (0.25 + rand() * 0.85) + close * 0.0015 * rand();
    const low = Math.max(
      0.01,
      Math.min(open, close) - body * (0.25 + rand() * 0.85) - close * 0.0015 * rand(),
    );
    const volume = Math.round(volumeBase * (0.45 + rand() * 0.9) * (1 + (body / close) * 8));
    return { t: dates[index] ?? String(index), o: open, h: high, l: low, c: close, v: volume };
  });
}

export function makeIntraday(seed: number, prev: number, end: number, count = INTRADAY) {
  const rand = mulberry32(seed);
  const out = [prev];
  for (let i = 1; i < count - 1; i += 1) {
    const bridge = prev + ((end - prev) * i) / (count - 1);
    const noise = (rand() - 0.5) * Math.abs(end) * 0.004;
    out.push(bridge + noise);
  }
  out.push(end);
  return out;
}

export function resample(values: number[], count = 72) {
  if (values.length === 0) return [];
  if (values.length === count) return values.slice();
  const last = values.length - 1;
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i / (count - 1)) * last;
    const i0 = Math.floor(t);
    const i1 = Math.min(last, i0 + 1);
    const f = t - i0;
    out.push(values[i0] * (1 - f) + values[i1] * f);
  }
  return out;
}

export function alignSeries(series: number[], end: number) {
  if (series.length === 0) return [];
  const last = series[series.length - 1] || end;
  const shift = end - last;
  const span = Math.max(1, series.length - 1);
  return series.map((value, index) => value + shift * (index / span));
}

export function detailCandles(input: {
  range: DetailRange;
  quote: number;
  intraday: number[];
  candles: Candle[];
  volume: number;
}): Candle[] {
  if (input.range === "1D") {
    const aligned = alignSeries(input.intraday, input.quote);
    return aligned.map((close, index) => {
      const open = index === 0 ? aligned[0] : aligned[index - 1];
      return {
        t: INTRA_LABELS[index] ?? String(index),
        o: open,
        h: Math.max(open, close),
        l: Math.min(open, close),
        c: close,
        v: input.volume <= 0 ? 0 : Math.max(1, Math.round(input.volume / aligned.length)),
      };
    });
  }
  const size = input.range === "1M" ? 21 : input.range === "3M" ? 63 : 252;
  const sliced = input.candles.slice(-size).map((candle) => ({ ...candle }));
  const last = sliced[sliced.length - 1];
  if (last) {
    last.c = input.quote;
    last.h = Math.max(last.h, input.quote);
    last.l = Math.min(last.l, input.quote);
  }
  return sliced;
}

export function bridgeSeries(start: number, end: number, seed: number, count = INTRADAY) {
  const rand = mulberry32(seed);
  const out: number[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i === 0) {
      out.push(start);
      continue;
    }
    if (i === count - 1) {
      out.push(end);
      continue;
    }
    const base = start + ((end - start) * i) / (count - 1);
    const noise = (rand() - 0.5) * Math.max(Math.abs(end - start) * 0.55, Math.abs(start) * 0.0015);
    out.push(base + noise);
  }
  return out;
}
