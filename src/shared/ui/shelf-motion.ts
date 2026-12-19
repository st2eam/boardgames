export const shelfEaseOut = [0.16, 1, 0.3, 1] as const;
export const shelfEaseInOut = [0.77, 0, 0.175, 1] as const;
export const shelfEaseDrawer = [0.32, 0.72, 0, 1] as const;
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

export const shelfSwap = {
  type: "spring",
  stiffness: 460,
  damping: 30,
  mass: 0.55,
} as const;

export const shelfMouse = {
  stiffness: 200,
  damping: 15,
  mass: 0.3,
} as const;

export const shelfPanel = {
  type: "spring",
  stiffness: 420,
  damping: 40,
  mass: 0.5,
} as const;
