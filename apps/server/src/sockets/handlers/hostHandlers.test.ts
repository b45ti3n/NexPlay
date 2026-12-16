import { afterEach, describe, expect, it } from "vitest";
import {
  type FakeSocketServer,
  roomWithConsole,
} from "../../testing/fakeSocketServer";

let server: FakeSocketServer | undefined;

afterEach(() => server?.roomManager.closeAll());

async function setup() {
  const ctx = await roomWithConsole();
  server = ctx.server;
  return ctx;
}

const errorCode = (response: unknown) =>
  (response as { ok: boolean; error?: { code: string } }).error?.code;

describe("host:command", () => {
  it("lets the console select and start a game, broadcasting room:state", async () => {
    const { consoleSocket, joinPad, room } = await setup();
    const alex = await joinPad("Alex");
    await joinPad("Sam");

    expect(
      await consoleSocket.request("host:command", {
        cmd: "selectGame",
        gameId: "duo",
      }),
    ).toEqual({ ok: true, data: {} });
    expect(
      await consoleSocket.request("host:command", { cmd: "start" }),
    ).toEqual({ ok: true, data: {} });

    expect(room.phase).toBe("playing");
    const states = alex.pad.eventsNamed("room:state") as {
      phase: string;
      selectedGameId: string | null;
    }[];
    expect(states.at(-1)).toMatchObject({
      phase: "playing",
      selectedGameId: "duo",
    });
  });

  it("lets the host's phone send commands", async () => {
    const { joinPad, room } = await setup();
    const host = await joinPad("Alex");

    const response = await host.pad.request("host:command", {
      cmd: "selectGame",
      gameId: "solo",
    });

    expect(response).toEqual({ ok: true, data: {} });
    expect(room.selectedGameId).toBe("solo");
  });

  it("answers NOT_HOST to another player", async () => {
    const { joinPad, room } = await setup();
    await joinPad("Alex");
    const sam = await joinPad("Sam");

    const response = await sam.pad.request("host:command", {
      cmd: "selectGame",
      gameId: "solo",
    });

    expect(errorCode(response)).toBe("NOT_HOST");
    expect(room.selectedGameId).toBeNull();
  });

  it("answers NOT_ALLOWED to a connection in no room", async () => {
    const { server } = await setup();
    const stray = server.connect("pad");
    const response = await stray.request("host:command", { cmd: "start" });
    expect(errorCode(response)).toBe("NOT_ALLOWED");
  });

  it("reports catalog, player count and phase errors", async () => {
    const { consoleSocket, joinPad } = await setup();
    await joinPad("Alex");
    const send = (command: object) =>
      consoleSocket.request("host:command", command);

    expect(errorCode(await send({ cmd: "selectGame", gameId: "nope" }))).toBe(
      "GAME_NOT_FOUND",
    );
    expect(errorCode(await send({ cmd: "start" }))).toBe("NOT_ALLOWED");
    await send({ cmd: "selectGame", gameId: "duo" });
    expect(errorCode(await send({ cmd: "start" }))).toBe("NOT_ENOUGH_PLAYERS");
    expect(errorCode(await send({ cmd: "backToLobby" }))).toBe("NOT_ALLOWED");
  });

  it("goes back to the lobby from a running game", async () => {
    const { consoleSocket, joinPad, room } = await setup();
    await joinPad("Alex");
    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "solo",
    });
    await consoleSocket.request("host:command", { cmd: "start" });

    const response = await consoleSocket.request("host:command", {
      cmd: "backToLobby",
    });

    expect(response).toEqual({ ok: true, data: {} });
    expect(room.toRoomState()).toMatchObject({ phase: "lobby", game: null });
  });

  it.each(["pause", "resume", "replay"])(
    "answers NOT_ALLOWED to %s until it exists",
    async (cmd) => {
      const { consoleSocket } = await setup();
      const response = await consoleSocket.request("host:command", { cmd });
      expect(errorCode(response)).toBe("NOT_ALLOWED");
    },
  );

  it("rejects an invalid command with INVALID_MESSAGE", async () => {
    const { consoleSocket } = await setup();
    const response = await consoleSocket.request("host:command", {
      cmd: "explode",
    });
    expect(errorCode(response)).toBe("INVALID_MESSAGE");
  });
});
