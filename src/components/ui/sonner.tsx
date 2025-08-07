import * as React from "react"

export interface ToasterProps {
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "top-center" | "bottom-center"
  expand?: boolean
  richColors?: boolean
  duration?: number
  gap?: number
  visibleToasts?: number
  closeButton?: boolean
  toastOptions?: any
  className?: string
  style?: React.CSSProperties
  offset?: string | number
  dir?: "rtl" | "ltr" | "auto"
  hotkey?: string[]
  invert?: boolean
  theme?: "light" | "dark" | "system"
  cn?: (...args: any[]) => string
  icons?: any
  pauseWhenPageIsHidden?: boolean
  [key: string]: any
}

export const Toaster: React.FC<ToasterProps> = () => {
  return null
}
