import type {
  ComponentSize,
  ComponentVariant,
  ControllerIcon,
} from "@nexplay/protocol";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronsUp,
  CircleDot,
  Flame,
  Hand,
  Heart,
  type LucideIcon,
  Pause,
  Play,
  Shield,
  Star,
  X,
  Zap,
} from "lucide-react";

/** The platform's palette (§8): games pick a variant, never a color. */
export const VARIANT_CLASSES: Record<ComponentVariant, string> = {
  primary: "bg-primary text-on-primary",
  secondary: "bg-chip text-ink",
  success: "bg-success text-white",
  danger: "bg-danger-bg text-danger-ink",
  neutral: "bg-card text-ink ring-2 ring-line",
};

/** Buttons: 56, 72 and 96 px at least, above the 44 px touch target. */
export const BUTTON_SIZE_CLASSES: Record<ComponentSize, string> = {
  sm: "min-h-14 min-w-14 px-3 text-base",
  md: "min-h-18 min-w-18 px-4 text-lg",
  lg: "min-h-24 min-w-24 px-5 text-xl",
};

export const DPAD_SIZE_CLASSES: Record<ComponentSize, string> = {
  sm: "size-32",
  md: "size-40",
  lg: "size-50",
};

export const ICON_SIZES: Record<ComponentSize, number> = {
  sm: 20,
  md: 26,
  lg: 34,
};

/** The icon set shipped with the pad: a game cannot load its own images. */
export const CONTROLLER_ICON_MAP: Record<ControllerIcon, LucideIcon> = {
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  jump: ChevronsUp,
  fire: Flame,
  shield: Shield,
  action: CircleDot,
  check: Check,
  close: X,
  pause: Pause,
  play: Play,
  star: Star,
  heart: Heart,
  bolt: Zap,
  hand: Hand,
};
