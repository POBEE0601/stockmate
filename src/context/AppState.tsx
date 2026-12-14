"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { derivePortfolio, executeOrder, INITIAL_CASH, INITIAL_POSITIONS, INITIAL_WATCH } from "@/lib/portfolio";
import { getStock, quotePrice } from "@/lib/stocks";
import { TONE_COLORS, type Tone } from "@/lib/tone";
import type { OrderInput, OrderResult, Position, ViewId } from "@/lib/types";

const TONE_KEY = "stockmate-tone";

let tickValue = 0;
const tickListeners = new Set<() => void>();
let tickTimer: number | null = null;

function subscribeTick(listener: () => void) {
  tickListeners.add(listener);
  if (tickTimer == null) {
    tickTimer = window.setInterval(() => {
      tickValue += 1;
      tickListeners.forEach((notify) => notify());
    }, 2800);
  }
  return () => {
    tickListeners.delete(listener);
    if (tickListeners.size === 0 && tickTimer != null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
  };
}

function getTick() {
  return tickValue;
}

function getTickServer() {
  return 0;
}

function useTick() {
  return useSyncExternalStore(subscribeTick, getTick, getTickServer);
}

type UiContextValue = {
  view: ViewId;
  setView: (view: ViewId) => void;
  tone: Tone;
  setTone: (tone: Tone) => void;
  colors: (typeof TONE_COLORS)[Tone];
  activeId: string | null;
  openStock: (id: string) => void;
  closeStock: () => void;
  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  cash: number;
  positions: Position[];
  watchIds: string[];
  toggleWatch: (id: string) => void;
  placeOrder: (input: OrderInput) => OrderResult;
};

type MarketContextValue = {
  tick: number;
  derived: ReturnType<typeof derivePortfolio>;
};

const UiContext = createContext<UiContextValue | null>(null);
const MarketContext = createContext<MarketContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const tick = useTick();
  const [view, setView] = useState<ViewId>("dashboard");
  const [tone, setToneState] = useState<Tone>("mint");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [positions, setPositions] = useState<Position[]>(INITIAL_POSITIONS);
  const [watchIds, setWatchIds] = useState<string[]>(INITIAL_WATCH);
  const [cash, setCash] = useState(INITIAL_CASH);

  const setTone = useCallback((next: Tone) => {
    setToneState(next);
    window.localStorage.setItem(TONE_KEY, next);
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(TONE_KEY);
    if (saved === "kr" || saved === "mint") {
      queueMicrotask(() => setToneState(saved));
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.tone = tone;
  }, [tone]);

  const derived = useMemo(() => derivePortfolio(positions, cash, tick), [positions, cash, tick]);

  const openStock = useCallback((id: string) => {
    if (!getStock(id)) return;
    setActiveId(id);
    setPaletteOpen(false);
  }, []);

  const closeStock = useCallback(() => setActiveId(null), []);

  const toggleWatch = useCallback((id: string) => {
    setWatchIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }, []);

  const placeOrder = useCallback(
    (input: OrderInput): OrderResult => {
      const stock = getStock(input.stockId);
      if (!stock) return { ok: false, text: "종목을 찾지 못했습니다." };
      const next = executeOrder({ positions, cash }, input, quotePrice(stock, tick), stock);
      if (next.result.ok) {
        setPositions(next.positions);
        setCash(next.cash);
      }
      return next.result;
    },
    [positions, cash, tick],
  );

  const placeOrderRef = useRef(placeOrder);
  useEffect(() => {
    placeOrderRef.current = placeOrder;
  }, [placeOrder]);
  const submitOrder = useCallback((input: OrderInput) => placeOrderRef.current(input), []);

  const ui = useMemo<UiContextValue>(
    () => ({
      view,
      setView,
      tone,
      setTone,
      colors: TONE_COLORS[tone],
      activeId,
      openStock,
      closeStock,
      paletteOpen,
      setPaletteOpen,
      cash,
      positions,
      watchIds,
      toggleWatch,
      placeOrder: submitOrder,
    }),
    [
      view,
      tone,
      setTone,
      activeId,
      openStock,
      closeStock,
      paletteOpen,
      cash,
      positions,
      watchIds,
      toggleWatch,
      submitOrder,
    ],
  );
  const market = useMemo<MarketContextValue>(() => ({ tick, derived }), [tick, derived]);

  return (
    <UiContext.Provider value={ui}>
      <MarketContext.Provider value={market}>{children}</MarketContext.Provider>
    </UiContext.Provider>
  );
}

export function useUi() {
  const context = useContext(UiContext);
  if (!context) throw new Error("useUi는 AppStateProvider 안에서만 쓸 수 있습니다.");
  return context;
}

export function useMarket() {
  const context = useContext(MarketContext);
  if (!context) throw new Error("useMarket는 AppStateProvider 안에서만 쓸 수 있습니다.");
  return context;
}

export function useApp() {
  return { ...useUi(), ...useMarket() };
}
