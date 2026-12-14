import type { Currency, Market } from "@/lib/types";

const integer = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
const indexFmt = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const usdFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatKRW(value: number) {
  return `${integer.format(Math.round(value))}원`;
}

export function formatSignedKRW(value: number) {
  if (value > 0.5) return `+${formatKRW(value)}`;
  if (value < -0.5) return `-${formatKRW(Math.abs(value))}`;
  return formatKRW(0);
}

export function formatUSD(value: number) {
  return usdFmt.format(value);
}

export function formatIndex(value: number) {
  return indexFmt.format(value);
}

export function formatPrice(currency: Currency, value: number) {
  if (currency === "USD") return formatUSD(value);
  if (currency === "KRW") return formatKRW(value);
  return formatIndex(value);
}

export function formatPct(value: number) {
  const abs = Math.abs(value).toFixed(2);
  if (value > 0.0005) return `+${abs}%`;
  if (value < -0.0005) return `-${abs}%`;
  return `${Number(abs).toFixed(2)}%`;
}

export function formatMultiple(value: number) {
  return `${value.toFixed(1)}배`;
}

export function formatVolume(value: number, market: Market) {
  if (value <= 0) return "—";
  if (market === "US") {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    return `${(value / 1_000).toFixed(1)}K`;
  }
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(2)}억`;
  if (value >= 10_000) return `${Math.round(value / 10_000).toLocaleString("ko-KR")}만`;
  return integer.format(value);
}

export function formatMan(value: number) {
  if (Math.abs(value) < 5_000) return "보합";
  const sign = value > 0 ? "+" : "-";
  const man = Math.round(Math.abs(value) / 10_000);
  return `${sign}${man.toLocaleString("ko-KR")}만 원`;
}
