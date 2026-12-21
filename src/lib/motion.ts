import type { Transition, Variants } from "motion/react";

export const pop: Transition = { type: "spring", stiffness: 520, damping: 17, mass: 0.8 };
export const settle: Transition = { type: "spring", stiffness: 260, damping: 13 };
export const unfurl: Transition = { type: "spring", stiffness: 300, damping: 19 };
export const tumble: Transition = { duration: 0.9, ease: [0.45, 0, 0.6, 1] };
export const glow: Transition = { duration: 2.4, ease: "easeInOut" };
export const hop: Transition = { type: "spring", stiffness: 600, damping: 12 };
export const press: Transition = { type: "spring", stiffness: 700, damping: 30 };

export const tapSquash = { scale: 0.97 };
export const liftHover = { y: -8, rotate: -4, scale: 1.05 };

export const stampIn: Variants = {
  hidden: { scale: 2, rotate: -16, opacity: 0 },
  shown: { scale: 1, rotate: -4, opacity: 1, transition: { ...pop, opacity: { duration: 0.08 } } },
};

export const popIn: Variants = {
  hidden: { scale: 0.4, opacity: 0 },
  shown: { scale: 1, opacity: 1, transition: { ...pop, opacity: { duration: 0.1 } } },
};

export const unfurlIn: Variants = {
  hidden: { scaleY: 0.08, rotate: -6, opacity: 0 },
  shown: { scaleY: 1, rotate: -1, opacity: 1, transition: { ...unfurl, opacity: { duration: 0.1 } } },
};

export const unfoldIn: Variants = {
  hidden: { rotateX: -80, scale: 0.6, opacity: 0 },
  shown: { rotateX: 0, scale: 1, opacity: 1, transition: { ...unfurl, opacity: { duration: 0.12 } } },
};

export const settleIn: Variants = {
  hidden: { y: -46, rotate: -20, opacity: 0 },
  shown: { y: 0, rotate: 0, opacity: 1, transition: { ...settle, opacity: { duration: 0.1 } } },
};
