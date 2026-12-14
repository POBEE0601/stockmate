import type { Transition } from "framer-motion";

export const spring: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
};

export const presence: Transition = {
  y: { type: "spring", stiffness: 380, damping: 30 },
  scale: { type: "spring", stiffness: 380, damping: 30 },
  opacity: { type: "spring", stiffness: 380, damping: 46, restDelta: 0.02 },
};
