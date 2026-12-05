import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useConsoleSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { paths } from "../../shared/routing/paths";
import { Button } from "../../shared/ui/Button";
import { FullscreenButton } from "../../shared/ui/FullscreenButton";
import { AppShell, CenteredMain } from "../../shared/ui/layout";
import { Notice } from "../../shared/ui/Notice";
import { DisplayTitle, Eyebrow, Lead } from "../../shared/ui/typography";

/** `/console`: the big screen's home, where a room is created. */
export function ConsoleHomePage() {
  const { session, state } = useConsoleSession();
  const navigate = useNavigate();

  // Coming back home lets go of the room that was open (not closed: its
  // players keep their seats until the console grace period ends).
  useEffect(() => {
    session.disconnect();
  }, [session]);

  const createRoom = async () => {
    const created = await session.createRoom();
    if (created.ok) navigate(paths.consoleRoom(created.data));
  };
  const creating = state.kind === "pending";

  return (
    <AppShell actions={<FullscreenButton />}>
      <CenteredMain labelledBy="home-title">
        <Eyebrow>Play together, simply</Eyebrow>
        <DisplayTitle id="home-title">
          The game plays on the big screen.
        </DisplayTitle>
        <Lead>
          Gather your friends around shared games. Your phones become your
          controllers.
        </Lead>
        <Button
          disabled={creating}
          onClick={() => void createRoom()}
          variant="primary"
        >
          {creating ? "Creating room…" : "Create a room"}
        </Button>
        {state.kind === "idle" && state.error && (
          <Notice className="mt-5" role="alert" tone="error">
            {errorMessage(state.error)}
          </Notice>
        )}
      </CenteredMain>
    </AppShell>
  );
}
