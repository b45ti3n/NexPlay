import type { RoomCode } from "@nexplay/protocol";
import { usePadSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { FullscreenButton } from "../../shared/ui/FullscreenButton";
import { AppShell, CenteredMain } from "../../shared/ui/layout";
import { Notice } from "../../shared/ui/Notice";
import { DisplayTitle, Eyebrow, Lead } from "../../shared/ui/typography";
import { EndedView } from "./components/EndedView";
import { JoinedView } from "./components/JoinedView";
import { JoinForm } from "./components/JoinForm";

/** `/pad/:code`: the phone joins the room, then stays seated in it. */
export function PadPage({ code }: { code: RoomCode }) {
  const { session, state } = usePadSession(code);

  return (
    <AppShell actions={<FullscreenButton />}>
      <CenteredMain labelledBy="pad-title">
        <Eyebrow>Room {code}</Eyebrow>

        {state.kind === "form" && (
          <>
            <DisplayTitle id="pad-title">Join the game.</DisplayTitle>
            <Lead>Choose a nickname to enter the room.</Lead>
            <JoinForm
              errorMessage={state.error ? errorMessage(state.error) : null}
              initialProfile={state.profile}
              key={state.profile?.nickname ?? ""}
              onSubmit={(profile) => void session.join(profile)}
              submitting={state.submitting}
            />
          </>
        )}

        {state.kind === "rejoining" && (
          <>
            <DisplayTitle id="pad-title">Rejoining the room…</DisplayTitle>
            <Notice className="mt-6" role="status" tone="warning">
              Reconnecting.
            </Notice>
          </>
        )}

        {state.kind === "joined" && (
          <JoinedView onLeave={() => void session.leave()} state={state} />
        )}

        {state.kind === "ended" && (
          <EndedView onRestart={() => session.restart()} state={state} />
        )}
      </CenteredMain>
    </AppShell>
  );
}
