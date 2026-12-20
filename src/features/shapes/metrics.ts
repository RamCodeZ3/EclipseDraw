export const capHeight = (h: number) => Math.min(14, h * 0.16)
export const headerHeight = (h: number) => Math.min(24, h * 0.25)
export const queueSlot = (w: number) => Math.min(16, w * 0.1)

/** Share of the height and width taken by the drawing of an icon with text. */
export const ICON_H = 0.62
export const ICON_W = 0.46
export const iconSize = (w: number, h: number) => Math.min(h * ICON_H, w * ICON_W)
