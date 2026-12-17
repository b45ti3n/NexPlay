import { afterEach, describe, expect, it } from "vitest";
import {
  type FakeSocketServer,
  roomWithConsole,
  testLayout,
} from "../../testing/fakeSocketServer";

let server: FakeSocketServer | undefined;

afterEach(() => server?.roomManager.closeAll());

async function setup() {
  const ctx = await roomWithConsole();
  server = ctx.server;
  return ctx;
}

describe("host:command", () => {
  it("selects then starts a game, and every client gets the new phase", async () => {
    const { consoleSocket, joinPad } = await setup();
    const { pad } = await joinPad();

    expect(
      await consoleSocket.request("host:command", {
        cmd: "selectGame",
        gameId: "test-pad",
      }),
    ).toEqual({ ok: true, data: {} });
    expect(pad.eventsNamed("room:state").at(-1)).toMatchObject({
      phase: "lobby",
      selectedGameId: "test-pad",
    });

    expect(
      await consoleSocket.request("host:command", { cmd: "start" }),
    ).toEqual({ ok: true, data: {} });
    const state = pad.eventsNamed("room:state").at(-1);
    expect(state).toMatchObject({
      phase: "playing",
      game: { id: "test-pad" },
    });
    expect(consoleSocket.eventsNamed("room:state").at(-1)).toEqual(state);
  });

  it("refuses to start without a selected game", async () => {
    const { consoleSocket } = await setup();

    expect(
      await consoleSocket.request("host:command", { cmd: "start" }),
    ).toMatchObject({ ok: false, error: { code: "GAME_NOT_FOUND" } });
  });

  it("refuses to select or start while a game is running", async () => {
    const { consoleSocket } = await setup();
    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "test-pad",
    });
    await consoleSocket.request("host:command", { cmd: "start" });

    expect(
      await consoleSocket.request("host:command", {
        cmd: "selectGame",
        gameId: "other",
      }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
    expect(
      await consoleSocket.request("host:command", { cmd: "start" }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
  });

  it("goes back to the lobby, keeps the seats and forgets the layout", async () => {
    const { consoleSocket, joinPad, room } = await setup();
    const { pad } = await joinPad();
    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "test-pad",
    });
    await consoleSocket.request("host:command", { cmd: "start" });
    await consoleSocket.request("pad:layout", {
      target: "all",
      layout: testLayout,
    });

    expect(
      await consoleSocket.request("host:command", { cmd: "backToLobby" }),
    ).toEqual({ ok: true, data: {} });
    expect(pad.eventsNamed("room:state").at(-1)).toMatchObject({
      phase: "lobby",
      game: null,
      selectedGameId: "test-pad",
      players: [{ nickname: "Alex" }],
    });
    expect(room.defaultLayout).toBeNull();
  });

  it("is refused to pads with NOT_HOST", async () => {
    const { joinPad } = await setup();
    const { pad } = await joinPad();

    expect(
      await pad.request("host:command", { cmd: "selectGame", gameId: "x" }),
    ).toMatchObject({ ok: false, error: { code: "NOT_HOST" } });
  });

  it("is refused to a console that does not own the room", async () => {
    const { server } = await setup();
    const otherConsole = server.connect("console");

    expect(
      await otherConsole.request("host:command", { cmd: "start" }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
  });

  it("answers commands not supported yet with NOT_ALLOWED", async () => {
    const { consoleSocket } = await setup();

    expect(
      await consoleSocket.request("host:command", { cmd: "pause" }),
    ).toMatchObject({ ok: false, error: { code: "NOT_ALLOWED" } });
  });
});

describe("game:crashed", () => {
  it("brings the room back to the lobby with the GAME_CRASHED notice", async () => {
    const { consoleSocket, joinPad } = await setup();
    const { pad } = await joinPad();
    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "test-pad",
    });
    await consoleSocket.request("host:command", { cmd: "start" });

    await consoleSocket.send("game:crashed", {});

    expect(pad.eventsNamed("room:state").at(-1)).toMatchObject({
      phase: "lobby",
      game: null,
      notice: "GAME_CRASHED",
    });
  });

  it("clears the notice when the next game is selected", async () => {
    const { consoleSocket } = await setup();
    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "test-pad",
    });
    await consoleSocket.request("host:command", { cmd: "start" });
    await consoleSocket.send("game:crashed", {});

    await consoleSocket.request("host:command", {
      cmd: "selectGame",
      gameId: "test-pad",
    });

    expect(consoleSocket.eventsNamed("room:state").at(-1)).toMatchObject({
      notice: null,
    });
  });

  it("is ignored in the lobby and refused to pads", async () => {
    const { consoleSocket, joinPad, room } = await setup();
    const { pad } = await joinPad();
    const rev = room.rev;

    await consoleSocket.send("game:crashed", {});
    expect(room.rev).toBe(rev);

    await pad.send("game:crashed", {});
    expect(pad.eventsNamed("error")).toMatchObject([{ code: "NOT_ALLOWED" }]);
  });
});
