import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type FakeSocketServer,
  roomWithConsole,
  testLayout,
} from "../../testing/fakeSocketServer";

let server: FakeSocketServer | undefined;

afterEach(() => {
  server?.roomManager.closeAll();
  vi.useRealTimers();
});

async function setup() {
  const ctx = await roomWithConsole();
  server = ctx.server;
  const alex = await ctx.joinPad("Alex");
  await ctx.consoleSocket.request("pad:layout", {
    target: "all",
    layout: testLayout,
  });
  return { ...ctx, alex };
}

const press = (seq: number, overrides: Record<string, unknown> = {}) => ({
  type: "button",
  c: "a",
  state: "down",
  lr: 1,
  seq,
  t: 123,
  ...overrides,
});

describe("input", () => {
  it("forwards a valid input to the console with playerId and st", async () => {
    vi.useFakeTimers({ now: 9_000 });
    const { consoleSocket, alex } = await setup();

    await alex.pad.send("input", press(1));

    expect(consoleSocket.eventsNamed("input:event")).toEqual([
      { ...press(1), playerId: alex.playerId, st: 9_000 },
    ]);
  });

  it("answers an invalid payload with an INVALID_MESSAGE error", async () => {
    const { consoleSocket, alex } = await setup();

    await alex.pad.send("input", { type: "button", c: "a" });

    expect(alex.pad.eventsNamed("error")).toMatchObject([
      { code: "INVALID_MESSAGE" },
    ]);
    expect(consoleSocket.eventsNamed("input:event")).toEqual([]);
  });

  it("drops inputs for an old layout silently", async () => {
    const { consoleSocket, alex } = await setup();

    await alex.pad.send("input", press(1, { lr: 0 }));

    expect(alex.pad.eventsNamed("error")).toEqual([]);
    expect(consoleSocket.eventsNamed("input:event")).toEqual([]);
  });

  it("rejects a component the layout does not have", async () => {
    const { consoleSocket, alex } = await setup();

    await alex.pad.send("input", press(1, { c: "nope" }));

    expect(alex.pad.eventsNamed("error")).toMatchObject([
      { code: "NOT_ALLOWED" },
    ]);
    expect(consoleSocket.eventsNamed("input:event")).toEqual([]);
  });

  it("drops out-of-order joystick inputs and clamps the vector", async () => {
    const { consoleSocket, alex } = await setup();
    const stick = (seq: number, x: number, y: number) => ({
      type: "joystick",
      c: "stick",
      x,
      y,
      lr: 1,
      seq,
      t: 0,
    });

    await alex.pad.send("input", stick(2, 1, 1));
    await alex.pad.send("input", stick(1, 0, 0));

    const events = consoleSocket.eventsNamed("input:event") as {
      x: number;
      y: number;
    }[];
    expect(events).toHaveLength(1);
    expect(events[0]?.x).toBeCloseTo(Math.SQRT1_2);
    expect(events[0]?.y).toBeCloseTo(Math.SQRT1_2);
  });

  it("accepts seq from 0 again after the pad reconnects", async () => {
    const { consoleSocket, alex, joinPad } = await setup();
    const move = (seq: number) => ({
      type: "dpad",
      c: "pad4",
      dir: "up",
      lr: 1,
      seq,
      t: 0,
    });
    await alex.pad.send("input", move(5));
    await alex.pad.drop();

    const back = await joinPad("Alex", alex.token);
    await back.pad.send("input", move(0));

    expect(consoleSocket.eventsNamed("input:event")).toHaveLength(2);
  });

  it("refuses inputs from a console or a pad without a seat", async () => {
    const { server, consoleSocket } = await setup();
    const stranger = server.connect("pad");

    await stranger.send("input", press(1));
    await consoleSocket.send("input", press(1));

    expect(stranger.eventsNamed("error")).toMatchObject([
      { code: "NOT_ALLOWED" },
    ]);
    expect(consoleSocket.eventsNamed("input:event")).toEqual([]);
  });
});
