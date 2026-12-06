import type { RoomCode } from "@nexplay/protocol";
import { usePadSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { AppShell, NarrowMain } from "../../shared/ui/layout";
import { Notice } from "../../shared/ui/Notice";
import { Pill } from "../../shared/ui/Pill";
import { Lead, PageTitle } from "../../shared/ui/typography";
import { EndedView } from "./components/EndedView";
import { JoinedView } from "./components/JoinedView";
import { JoinForm } from "./components/JoinForm";

/** `/pad/:code`: the phone joins the room, then stays seated in it. */
export function PadPage({ code }: { code: RoomCode }) {
  const { session, state } = usePadSession(code);

  return (
    <AppShell actions={<Pill>Room {code}</Pill>}>
      <NarrowMain labelledBy="pad-title">
        {state.kind === "form" && (
          <>
            <div className="flex flex-col gap-1.5">
              <PageTitle id="pad-title">Join a room</PageTitle>
              <Lead>Pick a name and an avatar for the big screen.</Lead>
            </div>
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
            <PageTitle id="pad-title">Rejoining…</PageTitle>
            <Notice role="status" tone="info">
              Getting your seat back in room {code}.
            </Notice>
          </>
        )}

        {state.kind === "joined" && (
          <JoinedView onLeave={() => void session.leave()} state={state} />
        )}

        {state.kind === "ended" && (
          <EndedView onRestart={() => session.restart()} state={state} />
        )}
      </NarrowMain>
    </AppShell>
  );
}
