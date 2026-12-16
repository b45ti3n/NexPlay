import type { CatalogGame, RoomState } from "@nexplay/protocol";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ConsoleSession } from "../../../realtime";
import { errorMessage } from "../../../shared/errors/errorMessages";
import { withDevMode } from "../../../shared/routing/devMode";
import { paths } from "../../../shared/routing/paths";
import { Button } from "../../../shared/ui/Button";
import { FullscreenButton } from "../../../shared/ui/FullscreenButton";
import { AppShell } from "../../../shared/ui/layout";
import { Notice } from "../../../shared/ui/Notice";
import { TextLink } from "../../../shared/ui/TextLink";
import { Lead, PageTitle } from "../../../shared/ui/typography";
import { RoomStatusPill } from "../components/RoomStatusPill";
import { useConsoleRoom } from "../roomContext";
import { useHostCommand } from "../useHostCommand";
import {
  type CarouselKey,
  nearestPosition,
  shouldBrowse,
  stepOf,
  wrapIndex,
} from "./carousel";
import { GameCarousel } from "./GameCarousel";
import { GameInfoPanel } from "./GameInfoPanel";
import { playerFit } from "./gameFacts";
import { useCatalog } from "./useCatalog";

function playersInRoom(count: number): string {
  if (count === 0) return "No players in the room yet.";
  return `${count} player${count === 1 ? "" : "s"} in the room.`;
}

/**
 * `/console/room/:code/catalog`: the game library, for the person in front of
 * the screen (the console is a room operator, §7). Left and right move
 * through an endless carousel of game cards, and the game in the center is
 * the room's selected game (`selectGame`); its details are in the panel on
 * the right. Enter or "Start game" sends `start`.
 */
export function CatalogPage() {
  const { room, session, status, message, devMode } = useConsoleRoom();
  const catalog = useCatalog();
  const lobbyPath = withDevMode(paths.consoleRoom(room.code), devMode);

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
        aria-labelledby="library-title"
        className="flex flex-1 flex-col gap-8 pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-2">
            <PageTitle id="library-title">Game library</PageTitle>
            <Lead>
              {playersInRoom(room.players.length)}{" "}
              <span id="library-keys">
                Use ← and → to browse the games, then Enter to start.
              </span>
            </Lead>
          </div>
          <TextLink to={lobbyPath}>Back to lobby</TextLink>
        </div>

        {status === "reconnecting" && (
          <Notice role="status" tone="warning">
            The connection to the server was lost. What is shown may be out of
            date.
          </Notice>
        )}
        {message && (
          <Notice role="alert" tone="error">
            {message}
          </Notice>
        )}

        {catalog.state.kind === "loading" && (
          <Notice role="status" tone="info">
            Loading the games…
          </Notice>
        )}
        {catalog.state.kind === "error" && (
          <div className="flex flex-wrap items-center gap-3">
            <Notice role="alert" tone="error">
              The list of games could not be loaded from the server.
            </Notice>
            <Button onClick={catalog.retry}>Try again</Button>
          </div>
        )}
        {catalog.state.kind === "ready" && catalog.state.games.length === 0 && (
          <Notice role="status" tone="info">
            No games are installed on this server yet.
          </Notice>
        )}
        {catalog.state.kind === "ready" && catalog.state.games.length > 0 && (
          <Library games={catalog.state.games} room={room} session={session} />
        )}
      </main>
    </AppShell>
  );
}

type LibraryProps = {
  games: CatalogGame[];
  room: RoomState;
  session: ConsoleSession;
};

function Library({ games, room, session }: LibraryProps) {
  const command = useHostCommand(session);
  const centerRef = useRef<HTMLButtonElement>(null);
  const count = games.length;
  const selectedIndex = games.findIndex((g) => g.id === room.selectedGameId);
  const [position, setPosition] = useState(() => Math.max(0, selectedIndex));
  /**
   * The game the operator moved to, until the server's `room:state` makes it
   * the selected game. The carousel follows key presses at once; "Start
   * game" waits for the server.
   */
  const wanted = useRef<string | null>(null);
  const current = wrapIndex(position, count);
  const game = games[current] as CatalogGame;
  const confirmed = room.selectedGameId === game.id;

  const { send } = command;
  const followServer = useCallback(
    (id: string | null) => {
      const index = games.findIndex((g) => g.id === id);
      if (index < 0) return;
      setPosition((p) =>
        wrapIndex(p, count) === index ? p : nearestPosition(p, index, count),
      );
    },
    [games, count],
  );

  const moveTo = (next: number) => {
    const target = games[wrapIndex(next, count)];
    if (!target || next === position) return;
    setPosition(next);
    if (target.id === room.selectedGameId && wanted.current === null) return;
    wanted.current = target.id;
    void send({ cmd: "selectGame", gameId: target.id }).then((ok) => {
      if (ok || wanted.current !== target.id) return;
      // Refused: back to what the server has.
      wanted.current = null;
      followServer(room.selectedGameId);
    });
  };

  // A new selection from the server: either the one the operator asked for
  // (it leads again), or one from someone else, when nothing is pending.
  useEffect(() => {
    const id = room.selectedGameId;
    if (wanted.current !== null) {
      if (id === wanted.current) wanted.current = null;
      return;
    }
    followServer(id);
  }, [room.selectedGameId, followServer]);

  // Nothing selected yet: the game in the center becomes the selection.
  const autoSelected = useRef(false);
  useEffect(() => {
    if (autoSelected.current || selectedIndex >= 0) return;
    autoSelected.current = true;
    const first = games[0];
    if (first) void send({ cmd: "selectGame", gameId: first.id });
  }, [games, selectedIndex, send]);

  // Focus starts on the carousel, so a remote can browse at once.
  useEffect(() => {
    centerRef.current?.focus();
  }, []);

  // Left and right browse from anywhere on the page (TV remotes).
  const moveRef = useRef(moveTo);
  moveRef.current = moveTo;
  const positionRef = useRef(position);
  positionRef.current = position;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!shouldBrowse(event)) return;
      event.preventDefault();
      moveRef.current(positionRef.current + stepOf(event.key as CarouselKey));
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const start = () => {
    if (!confirmed || !playerFit(game.players, room.players.length).fits) {
      return;
    }
    void send({ cmd: "start" });
  };

  return (
    <div className="flex flex-col gap-6">
      {command.error && (
        <Notice role="alert" tone="error">
          {errorMessage(command.error)}
        </Notice>
      )}
      <div className="grid items-stretch gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <div className="flex flex-col justify-center">
          <GameCarousel
            centerRef={centerRef}
            confirmed={confirmed}
            games={games}
            onActivate={start}
            onMove={moveTo}
            position={position}
          />
          {/* Announces the game in the center as it changes. */}
          <p aria-live="polite" className="sr-only">
            {game.name}, game {current + 1} of {count}.
          </p>
        </div>
        <GameInfoPanel
          confirmed={confirmed}
          game={game}
          onStart={start}
          playerCount={room.players.length}
          position={current + 1}
          starting={command.pending === "start"}
          total={count}
        />
      </div>
    </div>
  );
}
