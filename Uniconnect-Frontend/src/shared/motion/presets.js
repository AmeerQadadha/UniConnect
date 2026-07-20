/** Shared Framer Motion presets for tap, hover, and page transitions. */

export const pressTransition = { type: "spring", stiffness: 500, damping: 28 };

export const pressHover = { scale: 1.02 };
export const pressTap = { scale: 0.96 };

export const navTap = { scale: 0.98 };
export const navHover = { x: 2 };

export const backHover = { x: -3 };
export const backTap = { scale: 0.97 };

export const pageVariants = {
  initial: { opacity: 0, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -2 }
};

export const pageTransition = { duration: 0.14, ease: [0.25, 0.1, 0.25, 1] };
