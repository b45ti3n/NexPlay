import type { PadState } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { Avatar } from "../../../shared/ui/Avatar";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";
import { PageTitle } from "../../../shared/ui/typography";

type JoinedViewProps = {
  state: Extract<PadState, { kind: "joined" }>;
  onLeave: () => void;
};

/** The phone once seated: who you are, the link state, and a way out. */
export function JoinedView({ state, onLeave }: JoinedViewProps) {
  const me = state.room.players.find((p) => p.id === state.playerId);
  const online = state.link === "online";

  return (
    <div className="flex flex-1 flex-col items-center gap-5 text-center">
      {me && (
        <Avatar
          avatarId={me.avatarId}
          className="mt-6 size-36"
          slot={me.slot}
        />
      )}
      <PageTitle id="pad-title">{me?.nickname ?? "You're in"}</PageTitle>
      <p
        className="flex items-center gap-2 font-display text-xl font-semibold"
        role="status"
      >
        <span
          aria-hidden="true"
          className={
            online
              ? "size-2.5 rounded-full bg-success-dot"
              : "size-2.5 rounded-full border-2 border-ink-subtle"
          }
        />
        {online ? "Connected" : "Reconnecting…"}
      </p>
      <p className="font-extrabold text-ink-muted">
        You're in. The game shows on the big screen.
      </p>
      {state.notice && (
        <Notice role="alert" tone="error">
          {errorMessage(state.notice)}
        </Notice>
      )}
      <div className="flex-1" />
      <Button onClick={onLeave}>Leave room</Button>
    </div>
  );
}
