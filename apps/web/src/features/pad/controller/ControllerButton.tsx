import type { Component } from "@nexplay/protocol";
import { useEffect, useRef, useState } from "react";
import type { InputDraft } from "../../../realtime";
import { cx } from "../../../shared/ui/cx";
import { pressSource, releaseSource } from "./controllerLogic";
import {
  BUTTON_SIZE_CLASSES,
  CONTROLLER_ICON_MAP,
  ICON_SIZES,
  VARIANT_CLASSES,
} from "./controllerStyles";

type ControllerButtonProps = {
  component: Extract<Component, { type: "button" }>;
  disabled: boolean;
  onInput: (draft: InputDraft) => void;
};

const KEYS = new Set([" ", "Enter"]);

/**
 * A game button: `down` while held by a finger or the keyboard (Space,
 * Enter), `up` on release. Each finger is tracked on its own, so several
 * buttons can be held at once.
 */
export function ControllerButton({
  component,
  disabled,
  onInput,
}: ControllerButtonProps) {
  const sources = useRef<ReadonlySet<string>>(new Set());
  const [pressed, setPressed] = useState(false);
  const Icon = component.icon ? CONTROLLER_ICON_MAP[component.icon] : null;

  const send = (state: "down" | "up") => {
    setPressed(state === "down");
    onInput({ type: "button", c: component.id, state });
  };
  const press = (source: string) => {
    if (disabled) return;
    const next = pressSource(sources.current, source);
    sources.current = next.sources;
    if (next.send) send(next.send);
  };
  const release = (source: string) => {
    const next = releaseSource(sources.current, source);
    sources.current = next.sources;
    if (next.send) send(next.send);
  };

  // Losing the link drops every press: the game must not see a stuck button.
  useEffect(() => {
    if (!disabled) return;
    sources.current = new Set();
    setPressed(false);
  }, [disabled]);

  return (
    <button
      aria-disabled={disabled || undefined}
      aria-pressed={pressed}
      className={cx(
        "flex touch-none select-none flex-col items-center justify-center gap-1 rounded-tile font-display font-bold shadow-soft transition-transform motion-reduce:transition-none",
        VARIANT_CLASSES[component.variant],
        BUTTON_SIZE_CLASSES[component.size],
        pressed && "scale-95 brightness-90",
        disabled && "opacity-50",
      )}
      onBlur={() => release("key")}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!KEYS.has(e.key)) return;
        e.preventDefault();
        if (!e.repeat) press("key");
      }}
      onKeyUp={(e) => {
        if (KEYS.has(e.key)) release("key");
      }}
      onLostPointerCapture={(e) => release(`p${e.pointerId}`)}
      onPointerCancel={(e) => release(`p${e.pointerId}`)}
      onPointerDown={(e) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press(`p${e.pointerId}`);
      }}
      onPointerUp={(e) => release(`p${e.pointerId}`)}
      type="button"
    >
      {Icon && <Icon aria-hidden="true" size={ICON_SIZES[component.size]} />}
      <span>{component.label}</span>
    </button>
  );
}
