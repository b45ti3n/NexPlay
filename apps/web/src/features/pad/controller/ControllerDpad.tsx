import type { Component } from "@nexplay/protocol";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import type { InputDraft } from "../../../realtime";
import { cx } from "../../../shared/ui/cx";
import {
  arrowsToDirection,
  type DpadArrow,
  type DpadDirection,
  keyToArrow,
  pointToDirection,
} from "./controllerLogic";
import { DPAD_SIZE_CLASSES, VARIANT_CLASSES } from "./controllerStyles";

type ControllerDpadProps = {
  component: Extract<Component, { type: "dpad" }>;
  disabled: boolean;
  onInput: (draft: InputDraft) => void;
};

const ARMS: { arrow: DpadArrow; Icon: typeof ArrowUp; place: string }[] = [
  { arrow: "up", Icon: ArrowUp, place: "top-2 left-1/2 -translate-x-1/2" },
  {
    arrow: "down",
    Icon: ArrowDown,
    place: "bottom-2 left-1/2 -translate-x-1/2",
  },
  { arrow: "left", Icon: ArrowLeft, place: "top-1/2 left-2 -translate-y-1/2" },
  {
    arrow: "right",
    Icon: ArrowRight,
    place: "top-1/2 right-2 -translate-y-1/2",
  },
];

/**
 * A directional pad on one touch surface: the direction follows the thumb
 * as it slides, and is sent only when it changes (`none` on release). With
 * focus, the arrow keys drive it.
 */
export function ControllerDpad({
  component,
  disabled,
  onInput,
}: ControllerDpadProps) {
  const [dir, setDir] = useState<DpadDirection>("none");
  const current = useRef<DpadDirection>("none");
  const pointer = useRef<number | null>(null);
  const held = useRef<DpadArrow[]>([]);

  const update = (next: DpadDirection) => {
    if (next === current.current) return;
    current.current = next;
    setDir(next);
    onInput({ type: "dpad", c: component.id, dir: next });
  };

  const fromPointer = (e: PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const radius = rect.width / 2;
    const dx = (e.clientX - rect.left - radius) / radius;
    const dy = (e.clientY - rect.top - rect.height / 2) / radius;
    update(pointToDirection(dx, dy, component.directions));
  };

  const endPointer = (pointerId: number) => {
    if (pointer.current !== pointerId) return;
    pointer.current = null;
    update(arrowsToDirection(held.current, component.directions));
  };

  // Losing the link releases the pad locally (the server drops stale inputs).
  useEffect(() => {
    if (!disabled) return;
    pointer.current = null;
    held.current = [];
    current.current = "none";
    setDir("none");
  }, [disabled]);

  const active = (arrow: DpadArrow) => dir.split("-").includes(arrow);

  return (
    <button
      aria-disabled={disabled || undefined}
      aria-label={`${component.label}, directional pad: use the arrow keys`}
      className={cx(
        "relative shrink-0 touch-none select-none rounded-full shadow-soft",
        VARIANT_CLASSES[component.variant],
        DPAD_SIZE_CLASSES[component.size],
        disabled && "opacity-50",
      )}
      onBlur={() => {
        held.current = [];
        if (pointer.current === null) update("none");
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        const arrow = keyToArrow(e.key);
        if (!arrow) return;
        e.preventDefault();
        if (disabled || e.repeat || held.current.includes(arrow)) return;
        held.current = [...held.current, arrow];
        if (pointer.current === null) {
          update(arrowsToDirection(held.current, component.directions));
        }
      }}
      onKeyUp={(e) => {
        const arrow = keyToArrow(e.key);
        if (!arrow) return;
        held.current = held.current.filter((k) => k !== arrow);
        if (pointer.current === null) {
          update(arrowsToDirection(held.current, component.directions));
        }
      }}
      onLostPointerCapture={(e) => endPointer(e.pointerId)}
      onPointerCancel={(e) => endPointer(e.pointerId)}
      onPointerDown={(e) => {
        if (disabled || pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        fromPointer(e);
      }}
      onPointerMove={(e) => {
        if (pointer.current === e.pointerId) fromPointer(e);
      }}
      onPointerUp={(e) => endPointer(e.pointerId)}
      type="button"
    >
      {ARMS.map(({ arrow, Icon, place }) => (
        <span
          aria-hidden="true"
          className={cx(
            "absolute flex size-[30%] items-center justify-center rounded-2xl transition-transform motion-reduce:transition-none",
            place,
            active(arrow) ? "scale-110 bg-ink/25" : "bg-ink/10",
          )}
          key={arrow}
        >
          <Icon size={22} />
        </span>
      ))}
    </button>
  );
}
