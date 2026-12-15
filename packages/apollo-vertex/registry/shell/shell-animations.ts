export const sidebarSpring = {
  type: "spring",
  stiffness: 400,
  damping: 30,
  mass: 0.5,
} as const;

export const fastFadeTransition = {
  duration: 0.15,
  ease: [0.23, 1, 0.32, 1],
} as const;

export const textFadeVariants = {
  initial: { opacity: 0, x: -10 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0 },
};

export const scaleVariants = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
};
