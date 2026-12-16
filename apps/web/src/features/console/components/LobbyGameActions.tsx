import type { RoomState } from "@nexplay/protocol";
import type { ConsoleSession } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { withDevMode } from "../../../shared/routing/devMode";
import { paths } from "../../../shared/routing/paths";
import { Button, ButtonLink } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { Notice } from "../../../shared/ui/Notice";
import { Label } from "../../../shared/ui/typography";
import { playerFit, playersText } from "../catalog/gameFacts";
import { useCatalog } from "../catalog/useCatalog";
import { useHostCommand } from "../useHostCommand";

type LobbyGameActionsProps = {
  room: RoomState;
  session: ConsoleSession;
  devMode: boolean;
};

/**
 * The lobby's main action. Before a game is chosen: "Choose a game", which
 * opens the catalog. Once one is (by this screen or the host's phone): the
 * game, "Start game" and a way to change it. There is no "everyone is here"
 * state in the protocol: the game's player range decides when it can start.
 */
export function LobbyGameActions({
  room,
  session,
  devMode,
}: LobbyGameActionsProps) {
  const catalog = useCatalog();
  const command = useHostCommand(session);
  const catalogPath = withDevMode(paths.consoleCatalog(room.code), devMode);
  const game = catalog.find(room.selectedGameId);

  if (!room.selectedGameId) {
    return (
      <Card
        aria-label="Game"
        className="flex flex-wrap items-center justify-between gap-6 p-8 max-sm:p-6"
      >
        <p className="text-[1.375rem] leading-snug font-extrabold text-ink-muted">
          Everyone here? Pick what to play.
        </p>
        <ButtonLink size="lg" to={catalogPath} variant="primary">
          Choose a game
        </ButtonLink>
      </Card>
    );
  }

  const fit = game ? playerFit(game.players, room.players.length) : null;
  const hint = !game
    ? "Loading the game details…"
    : fit && !fit.fits
      ? fit.reason
      : playersText(game.players);

  return (
    <div className="flex flex-col gap-3">
      {command.error && (
        <Notice role="alert" tone="error">
          {errorMessage(command.error)}
        </Notice>
      )}
      <Card
        aria-label="Game"
        className="flex flex-wrap items-center justify-between gap-6 p-8 max-sm:p-6"
      >
        <div className="flex items-center gap-5">
          {game && (
            <img
              alt=""
              className="size-20 rounded-3xl"
              height={80}
              src={game.icon.url}
              width={80}
            />
          )}
          <div className="flex flex-col">
            <Label>Selected game</Label>
            <span className="font-display text-[1.75rem] leading-tight font-bold">
              {game?.name ?? room.selectedGameId}
            </span>
            <span
              className="font-extrabold text-ink-muted"
              id="lobby-start-hint"
            >
              {hint}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink className="mb-2" to={catalogPath}>
            Change game
          </ButtonLink>
          <Button
            aria-describedby="lobby-start-hint"
            disabled={!fit?.fits || command.pending === "start"}
            onClick={() => void command.send({ cmd: "start" })}
            size="lg"
            variant="primary"
          >
            {command.pending === "start" ? "Starting…" : "Start game"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
