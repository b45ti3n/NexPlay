import type { RoomState } from "@nexplay/protocol";
import { useState } from "react";
import type { ConsoleSession } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { FullscreenButton } from "../../../shared/ui/FullscreenButton";
import { AppShell } from "../../../shared/ui/layout";
import { Notice } from "../../../shared/ui/Notice";
import { Label, Lead, PageTitle } from "../../../shared/ui/typography";
import { useCatalog } from "../catalog/useCatalog";
import { RoomStatusPill } from "../components/RoomStatusPill";
import type { RoomLinkStatus } from "../roomContext";
import { useHostCommand } from "../useHostCommand";

const PHASE_LABELS: Record<Exclude<RoomState["phase"], "lobby">, string> = {
  playing: "Now playing",
  paused: "Paused",
  ended: "Game over",
};

type NowPlayingViewProps = {
  room: RoomState;
  session: ConsoleSession;
  status: RoomLinkStatus;
  message: string | null;
};

/**
 * The console while a game runs. The game runtime (sandboxed iframe and SDK,
 * ADR-0006) is not built yet, so this screen stands in for it and offers the
 * way back: `backToLobby` (§7).
 */
export function NowPlayingView({
  room,
  session,
  status,
  message,
}: NowPlayingViewProps) {
  const catalog = useCatalog();
  const command = useHostCommand(session);
  const [confirming, setConfirming] = useState(false);
  const gameId = room.game?.id ?? room.selectedGameId;
  const game = catalog.find(gameId);
  const phase = room.phase === "lobby" ? "playing" : room.phase;

  return (
    <AppShell
      actions={
        <>
          <RoomStatusPill room={room} status={status} />
          <FullscreenButton />
        </>
      }
    >
      <main
        aria-labelledby="now-playing-title"
        className="flex flex-1 flex-col items-center justify-center gap-8 pt-10"
      >
        {message && (
          <Notice role="alert" tone="error">
            {message}
          </Notice>
        )}
        {command.error && (
          <Notice role="alert" tone="error">
            {errorMessage(command.error)}
          </Notice>
        )}
        <Card className="flex w-full max-w-2xl flex-col items-center gap-6 p-10 text-center max-sm:p-6">
          {game && (
            <img
              alt={game.icon.alt}
              className="size-32 rounded-[2rem]"
              height={128}
              src={game.icon.url}
              width={128}
            />
          )}
          <div className="flex flex-col items-center gap-2">
            <Label className="text-[1.375rem]">{PHASE_LABELS[phase]}</Label>
            <PageTitle id="now-playing-title">
              {game?.name ?? gameId ?? "A game"}
            </PageTitle>
          </div>
          <Lead>
            Games can't run on NexPlay yet: this screen stands in for the game.
          </Lead>
          <Button
            disabled={command.pending === "backToLobby"}
            onClick={() => setConfirming(true)}
          >
            Back to lobby
          </Button>
        </Card>
      </main>

      <ConfirmDialog
        confirmLabel="Back to lobby"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void command.send({ cmd: "backToLobby" });
        }}
        open={confirming}
        title="End this game?"
      >
        Everyone goes back to the lobby, and this game's progress is lost.
      </ConfirmDialog>
    </AppShell>
  );
}
