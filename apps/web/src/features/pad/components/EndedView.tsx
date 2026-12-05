import type { PadState } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";
import { DisplayTitle } from "../../../shared/ui/typography";

type EndedState = Extract<PadState, { kind: "ended" }>;

function endMessage(state: EndedState): string {
  switch (state.reason) {
    case "left":
      return "You left the room.";
    case "closed":
      return "This room has been closed.";
    case "replaced":
      return errorMessage({ code: "REPLACED" });
    case "lost":
      return state.error
        ? errorMessage(state.error)
        : "The connection to the room was lost.";
  }
}

type EndedViewProps = {
  state: EndedState;
  /** Back to the join form. */
  onRestart: () => void;
};

/** The phone after its seat ended, with a way back unless the room is gone. */
export function EndedView({ state, onRestart }: EndedViewProps) {
  return (
    <>
      <DisplayTitle id="pad-title">You are no longer in the room.</DisplayTitle>
      <Notice className="my-6" role="alert" tone="error">
        {endMessage(state)}
      </Notice>
      {state.reason !== "closed" && (
        <Button onClick={onRestart}>Join again</Button>
      )}
    </>
  );
}
