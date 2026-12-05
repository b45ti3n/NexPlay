import type { PadState } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";
import { DisplayTitle, Lead } from "../../../shared/ui/typography";

type JoinedViewProps = {
  state: Extract<PadState, { kind: "joined" }>;
  onLeave: () => void;
};

/** The phone once seated in the room. */
export function JoinedView({ state, onLeave }: JoinedViewProps) {
  const me = state.room.players.find((p) => p.id === state.playerId);

  return (
    <>
      <DisplayTitle id="pad-title">You joined the room.</DisplayTitle>
      <Lead>Welcome, {me?.nickname ?? "player"}.</Lead>
      {state.link === "reconnecting" && (
        <Notice className="mb-5" role="status" tone="warning">
          Connection lost. Reconnecting…
        </Notice>
      )}
      {state.notice && (
        <Notice className="mb-5" role="alert" tone="error">
          {errorMessage(state.notice)}
        </Notice>
      )}
      <Button onClick={onLeave}>Leave the room</Button>
    </>
  );
}
