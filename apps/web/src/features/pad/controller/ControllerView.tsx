import type { Component, Layout } from "@nexplay/protocol";
import { useState } from "react";
import type { InputDraft, PadState } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { Avatar } from "../../../shared/ui/Avatar";
import { Button } from "../../../shared/ui/Button";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { Notice } from "../../../shared/ui/Notice";
import { ControllerButton } from "./ControllerButton";
import { ControllerDpad } from "./ControllerDpad";
import { groupByZone } from "./controllerLogic";
import { useWakeLock } from "./useWakeLock";

type ControllerViewProps = {
  state: Extract<PadState, { kind: "joined" }>;
  layout: Layout;
  onInput: (draft: InputDraft) => void;
  onLeave: () => void;
};

/**
 * The phone as a game controller (§8): the whole screen goes to the layout
 * sent by the game, under a thin bar with the player and the link state.
 */
export function ControllerView({
  state,
  layout,
  onInput,
  onLeave,
}: ControllerViewProps) {
  const [confirmLeave, setConfirmLeave] = useState(false);
  const me = state.room.players.find((p) => p.id === state.playerId);
  const online = state.link === "online";
  useWakeLock(true);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-page text-ink">
      <header className="flex items-center gap-3 px-4 py-2">
        {me && (
          <Avatar avatarId={me.avatarId} className="size-9" slot={me.slot} />
        )}
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-display font-bold">
            {me?.nickname ?? "You"}
          </span>
          <span className="text-sm text-ink-muted" role="status">
            {online ? "Connected" : "Reconnecting…"}
          </span>
        </div>
        <h1 className="truncate font-display text-lg font-bold max-sm:sr-only">
          {layout.title}
        </h1>
        <Button onClick={() => setConfirmLeave(true)}>Leave</Button>
      </header>

      {layout.orientation === "landscape" && (
        <Notice className="mx-4 landscape:hidden" role="status" tone="info">
          Turn your phone sideways for a better grip.
        </Notice>
      )}
      {state.notice && (
        <Notice className="mx-4" role="alert" tone="error">
          {errorMessage(state.notice)}
        </Notice>
      )}

      <main
        aria-label={layout.title}
        className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 landscape:py-2"
      >
        <ControllerZones
          components={layout.components}
          disabled={!online}
          onInput={onInput}
        />
      </main>

      <ConfirmDialog
        confirmLabel="Leave room"
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false);
          onLeave();
        }}
        open={confirmLeave}
        title="Leave the room?"
      >
        You will lose your seat in this game.
      </ConfirmDialog>
    </div>
  );
}

type ZonesProps = {
  components: readonly Component[];
  disabled: boolean;
  onInput: (draft: InputDraft) => void;
};

/**
 * Landscape: top, then left | center | right, then bottom. Portrait: the
 * zones stack in that same order (DOM order), so no script is needed.
 */
function ControllerZones({ components, disabled, onInput }: ZonesProps) {
  const groups = groupByZone(components);
  const middle = groups.filter(([zone]) =>
    ["left", "center", "right"].includes(zone),
  );
  const top = groups.find(([zone]) => zone === "top");
  const bottom = groups.find(([zone]) => zone === "bottom");

  const zone = ([name, list]: (typeof groups)[number]) => (
    <section
      aria-label={`${name} controls`}
      className="flex flex-1 flex-wrap content-center items-center justify-center gap-4"
      key={name}
    >
      {list.map((component) => (
        <ControllerComponent
          component={component}
          disabled={disabled}
          key={component.id}
          onInput={onInput}
        />
      ))}
    </section>
  );

  return (
    <>
      {top && zone(top)}
      {middle.length > 0 && (
        <div className="flex flex-1 flex-col gap-4 landscape:flex-row">
          {middle.map(zone)}
        </div>
      )}
      {bottom && zone(bottom)}
    </>
  );
}

function ControllerComponent({
  component,
  disabled,
  onInput,
}: {
  component: Component;
  disabled: boolean;
  onInput: (draft: InputDraft) => void;
}) {
  switch (component.type) {
    case "button":
      return (
        <ControllerButton
          component={component}
          disabled={disabled}
          onInput={onInput}
        />
      );
    case "dpad":
      return (
        <ControllerDpad
          component={component}
          disabled={disabled}
          onInput={onInput}
        />
      );
    default:
      // joystick, text and choice come later (#80, P2).
      return (
        <div className="flex min-h-18 min-w-32 flex-col items-center justify-center rounded-tile border-2 border-dashed border-line px-4 py-2 text-center text-ink-muted">
          <span className="font-display font-bold">{component.label}</span>
          <span className="text-sm">Control unavailable</span>
        </div>
      );
  }
}
