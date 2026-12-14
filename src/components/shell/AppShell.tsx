"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { BriefingView } from "@/components/briefing/BriefingView";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { StockDetail } from "@/components/detail/StockDetail";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { WatchlistView } from "@/components/watchlist/WatchlistView";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { Dock } from "@/components/shell/Dock";
import { DropletTabs } from "@/components/ui/DropletTabs";
import { AppStateProvider, useUi } from "@/context/AppState";
import { presence } from "@/lib/motion";

export function AppShell() {
  return (
    <AppStateProvider>
      <Frame />
    </AppStateProvider>
  );
}

function Frame() {
  const { view, tone, setTone, paletteOpen, setPaletteOpen, activeId, closeStock } = useUi();
  const overlay = useRef({ palette: false, detail: false });

  useEffect(() => {
    overlay.current = { palette: paletteOpen, detail: activeId != null };
  }, [paletteOpen, activeId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (event.key === "Escape") {
        if (overlay.current.palette) setPaletteOpen(false);
        else if (overlay.current.detail) closeStock();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setPaletteOpen, closeStock]);

  useEffect(() => {
    document.body.style.overflow = paletteOpen || activeId != null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [paletteOpen, activeId]);

  return (
    <div className="relative min-h-full">
      <header className="sticky top-0 z-30 border-b border-white/15 bg-[#090A0F]/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.16)] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-white/15 bg-white/[0.05] text-sm shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]">
              S
            </div>
            <div>
              <div className="text-[15px] font-medium tracking-tight">StockMate</div>
              <div className="text-xs text-white/45">12월 14일 월요일 · 데모 시세</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-white/40 sm:inline">등락색</span>
            <DropletTabs
              layoutId="tone-droplet"
              label="등락 색"
              value={tone}
              options={[
                { id: "mint", label: "글로벌" },
                { id: "kr", label: "한국" },
              ]}
              onChange={setTone}
            />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-32 pt-6 sm:px-6">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={presence}
          >
            {view === "dashboard" ? <Dashboard /> : null}
            {view === "watchlist" ? <WatchlistView /> : null}
            {view === "portfolio" ? <PortfolioView /> : null}
            {view === "briefing" ? <BriefingView /> : null}
          </motion.div>
      </main>
      <Dock />
      <CommandPalette />
      <StockDetail />
    </div>
  );
}
