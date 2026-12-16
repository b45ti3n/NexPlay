import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useConsoleSession } from "../../realtime";
import { errorMessage } from "../../shared/errors/errorMessages";
import { useDevMode, withDevMode } from "../../shared/routing/devMode";
import { paths } from "../../shared/routing/paths";
import { Button } from "../../shared/ui/Button";
import { FullscreenButton } from "../../shared/ui/FullscreenButton";
import { AppShell } from "../../shared/ui/layout";
import { Notice } from "../../shared/ui/Notice";
import { HeroTitle, Highlight, Lead } from "../../shared/ui/typography";
import { HomeIllustration } from "./components/HomeIllustration";
import { JoinCodeForm } from "./components/JoinCodeForm";

/** `/console`: the big screen's home, where a room is created. */
export function ConsoleHomePage() {
  const { session, state } = useConsoleSession();
  const navigate = useNavigate();
  const devMode = useDevMode();

  // Coming back home lets go of the room that was open (not closed: its
  // players keep their seats until the console grace period ends).
  useEffect(() => {
    session.disconnect();
  }, [session]);

  const createRoom = async () => {
    const created = await session.createRoom();
    if (created.ok) {
      navigate(withDevMode(paths.consoleRoom(created.data), devMode));
    }
  };
  const creating = state.kind === "pending";

  return (
    <AppShell actions={<FullscreenButton />}>
      <main
        aria-labelledby="home-title"
        className="grid flex-1 items-center gap-14 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] xl:gap-20"
      >
        <div className="flex flex-col gap-6">
          <HeroTitle id="home-title">
            Your phone is the <Highlight>controller.</Highlight>
          </HeroTitle>
          <Lead className="max-w-xl">
            Open a room on the big screen, join from your phone and play
            together. Nothing to install.
          </Lead>
          <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-6">
            <Button
              disabled={creating}
              onClick={() => void createRoom()}
              size="lg"
              variant="primary"
            >
              {creating ? "Creating room…" : "Create room"}
            </Button>
            <JoinCodeForm />
          </div>
          {state.kind === "idle" && state.error && (
            <Notice className="max-w-xl" role="alert" tone="error">
              {errorMessage(state.error)}
            </Notice>
          )}
        </div>
        <HomeIllustration className="w-full overflow-visible max-lg:hidden" />
      </main>
    </AppShell>
  );
}
