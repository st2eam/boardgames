export const shelfEaseOut = [0.16, 1, 0.3, 1] as const;
export const shelfFade = { duration: 0.15, ease: shelfEaseOut } as const;
export const shelfInstant = { duration: 0 } as const;

export const shelfPress = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.6,
} as const;

export const shelfIndicator = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.6,
} as const;

export const shelfPanel = {
  type: "spring",
  stiffness: 420,
  damping: 40,
  mass: 0.5,
} as const;
