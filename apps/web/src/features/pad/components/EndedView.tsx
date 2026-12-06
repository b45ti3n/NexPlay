import type { PadState } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { paths } from "../../../shared/routing/paths";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";
import { TextLink } from "../../../shared/ui/TextLink";
import { PageTitle } from "../../../shared/ui/typography";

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

/**
 * The phone after its seat ended. Leaving was the player's choice, so it is
 * stated calmly; anything else is an alert. There is always a next step:
 * back into this room, or another code when this one is gone.
 */
export function EndedView({ state, onRestart }: EndedViewProps) {
  const left = state.reason === "left";
  return (
    <div className="flex flex-1 flex-col gap-6">
      <PageTitle id="pad-title">
        {left ? "See you soon." : "You're out of the room."}
      </PageTitle>
      <Notice role={left ? "status" : "alert"} tone={left ? "info" : "error"}>
        {endMessage(state)}
      </Notice>
      <div className="flex-1" />
      {state.reason === "closed" ? (
        <TextLink className="self-center" to={paths.console}>
          Enter another code
        </TextLink>
      ) : (
        <Button
          className="w-full"
          onClick={onRestart}
          size="lg"
          variant="primary"
        >
          Join again
        </Button>
      )}
    </div>
  );
}
