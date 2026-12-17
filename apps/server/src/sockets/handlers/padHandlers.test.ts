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

describe("pad:layout", () => {
  it("sends the layout to every connected pad and acks who got it", async () => {
    const { consoleSocket, joinPad } = await setup();
    const alex = await joinPad("Alex");
    const sam = await joinPad("Sam");
    await sam.pad.drop();

    const response = await consoleSocket.request("pad:layout", {
      target: "all",
      layout: testLayout,
    });

    expect(response).toEqual({
      ok: true,
      data: { delivered: [alex.playerId] },
    });
    expect(alex.pad.eventsNamed("pad:layout")).toEqual([
      { layout: testLayout, layoutRev: 1 },
    ]);
  });

  it("targets players by id and bumps layoutRev on each change", async () => {
    const { consoleSocket, joinPad } = await setup();
    const alex = await joinPad("Alex");
    const sam = await joinPad("Sam");

    await consoleSocket.request("pad:layout", {
      target: [alex.playerId],
      layout: testLayout,
    });
    await consoleSocket.request("pad:layout", {
      target: [alex.playerId],
      layout: testLayout,
    });

    expect(alex.pad.eventsNamed("pad:layout")).toMatchObject([
      { layoutRev: 1 },
      { layoutRev: 2 },
    ]);
    expect(sam.pad.eventsNamed("pad:layout")).toEqual([]);
  });

  it("is refused to pads and to a console without the room", async () => {
    const { server, joinPad } = await setup();
    const { pad } = await joinPad();
    const otherConsole = server.connect("console");
    const payload = { target: "all", layout: testLayout };

    expect(await pad.request("pad:layout", payload)).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
    expect(await otherConsole.request("pad:layout", payload)).toMatchObject({
      ok: false,
      error: { code: "NOT_ALLOWED" },
    });
  });

  it("rejects an invalid layout", async () => {
    const { consoleSocket } = await setup();

    expect(
      await consoleSocket.request("pad:layout", {
        target: "all",
        layout: { ...testLayout, components: [] },
      }),
    ).toMatchObject({ ok: false, error: { code: "INVALID_MESSAGE" } });
  });

  it("gives a late joiner the last layout sent to all", async () => {
    const { consoleSocket, joinPad } = await setup();
    await consoleSocket.request("pad:layout", {
      target: "all",
      layout: testLayout,
    });

    const { response } = await joinPad("Late");

    expect(response.data).toMatchObject({ layout: testLayout, layoutRev: 1 });
  });

  it("gives the layout back on reconnection, in the ack and as an event", async () => {
    const { consoleSocket, joinPad } = await setup();
    const alex = await joinPad("Alex");
    await consoleSocket.request("pad:layout", {
      target: "all",
      layout: testLayout,
    });
    await alex.pad.drop();

    const back = await joinPad("Alex", alex.token);

    expect(back.response.data).toMatchObject({
      layout: testLayout,
      layoutRev: 1,
    });
    expect(back.pad.eventsNamed("pad:layout")).toEqual([
      { layout: testLayout, layoutRev: 1 },
    ]);
  });
});
