"use client";

import { motion } from "framer-motion";
import { spring } from "@/lib/motion";

export function DropletTabs<T extends string>({
  layoutId,
  value,
  options,
  onChange,
  label,
}: {
  layoutId: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  label: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.05] p-1 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
    >
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className="relative rounded-full px-3 py-1.5 text-xs text-white/80"
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-white/[0.12] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28)]"
                transition={spring}
              />
            ) : null}
            <motion.span whileTap={{ scale: 0.97 }} transition={spring} className="relative block tabular-nums">
              {option.label}
            </motion.span>
          </button>
        );
      })}
    </div>
  );
}
