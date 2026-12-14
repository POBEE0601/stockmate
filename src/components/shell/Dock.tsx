"use client";

import { motion } from "framer-motion";
import { LayoutDashboard, PieChart, ScrollText, Search, Star } from "lucide-react";
import { glassClass } from "@/components/ui/Glass";
import { useUi } from "@/context/AppState";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import type { ViewId } from "@/lib/types";

const ITEMS: { id: ViewId; label: string; hint: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "대시보드", hint: "대시보드", icon: LayoutDashboard },
  { id: "watchlist", label: "관심종목", hint: "관심종목", icon: Star },
  { id: "portfolio", label: "분석", hint: "포트폴리오 분석", icon: PieChart },
  { id: "briefing", label: "시황", hint: "AI 시황 브리핑", icon: ScrollText },
];

export function Dock() {
  const { view, setView, setPaletteOpen } = useUi();

  return (
    <div className="pointer-events-none fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2">
      <nav
        aria-label="주 메뉴"
        className={cn(glassClass, "pointer-events-auto flex items-center gap-1 rounded-full p-1.5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_24px_80px_-24px_rgba(0,0,0,0.85)]")}
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              aria-label={item.hint}
              onClick={() => setView(item.id)}
              className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm text-white/80 sm:px-4"
            >
              {active ? (
                <motion.span
                  layoutId="dock-droplet"
                  className="absolute inset-0 rounded-full bg-white/[0.12] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]"
                  transition={spring}
                />
              ) : null}
              <Icon size={16} strokeWidth={1.6} className="relative" />
              <span className="relative hidden md:inline">{item.label}</span>
            </button>
          );
        })}
        <span className="mx-1 hidden h-6 w-px bg-white/15 sm:block" aria-hidden />
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm text-white/80"
          aria-label="종목 검색"
        >
          <Search size={16} strokeWidth={1.6} />
          <kbd className="hidden rounded-md border border-white/15 px-1.5 py-0.5 text-[10px] text-white/55 sm:inline">
            Ctrl K
          </kbd>
        </button>
      </nav>
    </div>
  );
}
