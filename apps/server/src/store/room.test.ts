import { TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../errors.js";
import { type PlayerSeat, Room } from "./room.js";

const a11y = { largeText: false, reduceFlashing: false, noVibration: false };

function makeRoom(onClose = vi.fn()) {
  return new Room("ABCDE", "console-socket", onClose, "console-token");
}

function makeSeat(overrides: Partial<PlayerSeat> = {}): PlayerSeat {
  return {
    id: "p_ab",
    slot: 0,
    nickname: "Alex",
    avatarId: "avatar-01",
    connected: false,
    a11y,
    token: "player-token",
    socketId: null,
    timeout: null,
    ...overrides,
  };
}

afterEach(() => vi.useRealTimers());

describe("Room", () => {
  it("starts in the lobby with its console connected and no players", () => {
    const room = makeRoom();

    expect(room.code).toBe("ABCDE");
    expect(room.phase).toBe("lobby");
    expect(room.consoleSocketId).toBe("console-socket");
    expect(room.players.size).toBe(0);
    expect(room.hostId).toBeNull();
  });

  it("adds the first player as host in the first slot", () => {
    const room = makeRoom();

    const player = room.addPlayer("Alex", "avatar-01", a11y, "player-socket");

    expect(player).toMatchObject({
      slot: 0,
      nickname: "Alex",
      avatarId: "avatar-01",
      connected: true,
      socketId: "player-socket",
      a11y,
      timeout: null,
    });
    expect(room.players.get(player.id)).toBe(player);
    expect(room.hostId).toBe(player.id);
  });

  it("rejects a nickname already used in the room", () => {
    const room = makeRoom();
    const existing = makeSeat();
    room.players.set(existing.id, existing);

    expect(() =>
      room.addPlayer("Alex", "avatar-02", a11y, "another-socket"),
    ).toThrow(new AppError("NICKNAME_TAKEN"));
  });

  it("reconnects a player by token and clears their grace timeout", () => {
    vi.useFakeTimers();
    const room = makeRoom();
    const timersBeforeReconnect = vi.getTimerCount();
    const timeout = setTimeout(() => {}, 10_000);
    const player = makeSeat({ timeout });
    room.players.set(player.id, player);

    const reconnected = room.reconnectPlayer("player-token", "new-socket");

    expect(reconnected).toBe(player);
    expect(player.connected).toBe(true);
    expect(player.socketId).toBe("new-socket");
    expect(player.timeout).toBe(null);
    expect(vi.getTimerCount()).toBe(timersBeforeReconnect);
  });

  it("rejects an unknown reconnect token", () => {
    const room = makeRoom();

    expect(() => room.reconnectPlayer("unknown", "socket")).toThrow(
      new AppError("UNKNOWN_TOKEN"),
    );
  });

  it("removes a player and clears their timeout", () => {
    vi.useFakeTimers();
    const room = makeRoom();
    const timersBeforeRemoval = vi.getTimerCount();
    const timeout = setTimeout(() => {}, 10_000);
    const player = makeSeat({ timeout });
    room.players.set(player.id, player);

    room.removePlayer(player.id);

    expect(room.players.has(player.id)).toBe(false);
    expect(vi.getTimerCount()).toBe(timersBeforeRemoval);
  });

  it("does nothing when asked to remove an unknown player", () => {
    const room = makeRoom();

    expect(() => room.removePlayer("p_unknown")).not.toThrow();
    expect(room.players.size).toBe(0);
  });

  it("closes the room after the console grace period", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const room = makeRoom(onClose);

    room.handleConsoleDisconnect();
    vi.advanceTimersByTime(TIMEOUTS.consoleGraceMs);

    expect(onClose).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledWith(
      room,
      "Console disconnected for too long",
    );
  });

  it("removeAll clears players and outstanding timers", () => {
    vi.useFakeTimers();
    const room = makeRoom();
    room.players.set(
      "p_ab",
      makeSeat({ timeout: setTimeout(() => {}, 20_000) }),
    );
    room.consoleTimeout = setTimeout(() => {}, 20_000);
    room.touch();

    room.removeAll();

    expect(room.players.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
