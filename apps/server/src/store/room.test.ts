import { type Layout, TIMEOUTS } from "@nexplay/protocol";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../errors";
import { a11y, testGames } from "../testing/fakeSocketServer";
import { type PlayerSeat, Room } from "./room";

function makeRoom() {
  const events = {
    onChange: vi.fn(),
    onCloseRequest: vi.fn(),
    onLatencyReport: vi.fn(),
  };
  const room = new Room("ABCDE", "console-socket", "console-token", events);
  return { room, events };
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
    rtt: null,
    layout: null,
    layoutRev: 0,
    lastSeq: null,
    ...overrides,
  };
}

afterEach(() => vi.useRealTimers());

describe("Room", () => {
  it("starts in the lobby with its console connected and no players", () => {
    const { room } = makeRoom();

    expect(room.code).toBe("ABCDE");
    expect(room.phase).toBe("lobby");
    expect(room.rev).toBe(0);
    expect(room.consoleSocketId).toBe("console-socket");
    expect(room.players.size).toBe(0);
    expect(room.hostId).toBeNull();
  });

  it("adds the first player as host in the first slot", () => {
    const { room } = makeRoom();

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

  it("bumps rev and notifies on every RoomState change", () => {
    const { room, events } = makeRoom();

    const player = room.addPlayer("Alex", "avatar-01", a11y, "s1");
    expect(room.rev).toBe(1);
    room.handlePlayerDisconnect(player.id, "s1");
    expect(room.rev).toBe(2);
    room.reconnectPlayer(player.token, "s2");
    expect(room.rev).toBe(3);
    room.removePlayer(player.id);
    expect(room.rev).toBe(4);

    expect(events.onChange).toHaveBeenCalledTimes(4);
    expect(events.onChange).toHaveBeenCalledWith(room);
    expect(room.toRoomState().rev).toBe(4);
  });

  it("rejects a nickname already used in the room, ignoring case", () => {
    const { room } = makeRoom();
    room.players.set("p_ab", makeSeat());

    expect(() =>
      room.addPlayer("aLEX", "avatar-02", a11y, "another-socket"),
    ).toThrow(AppError);
    expect(() =>
      room.addPlayer("aLEX", "avatar-02", a11y, "another-socket"),
    ).toThrow(expect.objectContaining({ code: "NICKNAME_TAKEN" }));
  });

  it("rejects a fifth player", () => {
    const { room } = makeRoom();
    for (const name of ["A", "B", "C", "D"]) {
      room.addPlayer(name, "avatar-01", a11y, `socket-${name}`);
    }

    expect(() => room.addPlayer("E", "avatar-01", a11y, "s")).toThrow(
      expect.objectContaining({ code: "ROOM_FULL" }),
    );
  });

  it("reconnects a player by token and clears their grace timeout", () => {
    vi.useFakeTimers();
    const { room } = makeRoom();
    const timersBeforeReconnect = vi.getTimerCount();
    const player = makeSeat({ timeout: setTimeout(() => {}, 10_000) });
    room.players.set(player.id, player);

    const { player: reconnected, replacedSocketId } = room.reconnectPlayer(
      "player-token",
      "new-socket",
    );

    expect(reconnected).toBe(player);
    expect(replacedSocketId).toBeNull();
    expect(player.connected).toBe(true);
    expect(player.socketId).toBe("new-socket");
    expect(player.timeout).toBe(null);
    expect(vi.getTimerCount()).toBe(timersBeforeReconnect);
  });

  it("reports the socket replaced when the seat is still connected", () => {
    const { room } = makeRoom();
    const player = room.addPlayer("Alex", "avatar-01", a11y, "old-socket");

    const { replacedSocketId } = room.reconnectPlayer(
      player.token,
      "new-socket",
    );

    expect(replacedSocketId).toBe("old-socket");
  });

  it("rejects an unknown reconnect token", () => {
    const { room } = makeRoom();

    expect(() => room.reconnectPlayer("unknown", "socket")).toThrow(
      new AppError("UNKNOWN_TOKEN"),
    );
  });

  it("checks the console token even while the console is connected", () => {
    const { room } = makeRoom();

    expect(() => room.reconnectConsole("bad-token", "intruder")).toThrow(
      new AppError("UNKNOWN_TOKEN"),
    );
    expect(room.consoleSocketId).toBe("console-socket");
  });

  it("gives the room to a new console socket and reports the old one", () => {
    const { room } = makeRoom();

    expect(room.reconnectConsole("console-token", "new-console")).toBe(
      "console-socket",
    );
    expect(room.consoleSocketId).toBe("new-console");
    expect(room.reconnectConsole("console-token", "new-console")).toBeNull();
  });

  it("removes a player and clears their timeout", () => {
    vi.useFakeTimers();
    const { room } = makeRoom();
    const timersBeforeRemoval = vi.getTimerCount();
    const player = makeSeat({ timeout: setTimeout(() => {}, 10_000) });
    room.players.set(player.id, player);

    room.removePlayer(player.id);

    expect(room.players.has(player.id)).toBe(false);
    expect(vi.getTimerCount()).toBe(timersBeforeRemoval);
  });

  it("does nothing when asked to remove an unknown player", () => {
    const { room, events } = makeRoom();

    expect(() => room.removePlayer("p_unknown")).not.toThrow();
    expect(room.players.size).toBe(0);
    expect(events.onChange).not.toHaveBeenCalled();
  });

  it("passes the host role to the lowest slot, then to nobody", () => {
    const { room } = makeRoom();
    const host = room.addPlayer("A", "avatar-01", a11y, "s0");
    const second = room.addPlayer("B", "avatar-01", a11y, "s1");
    const third = room.addPlayer("C", "avatar-01", a11y, "s2");
    room.removePlayer(second.id);

    room.removePlayer(host.id);
    expect(room.hostId).toBe(third.id);
    expect(room.toRoomState().players[0]?.isHost).toBe(true);

    room.removePlayer(third.id);
    expect(room.hostId).toBeNull();

    const next = room.addPlayer("D", "avatar-01", a11y, "s3");
    expect(room.hostId).toBe(next.id);
  });

  it("marks a disconnected player and frees the seat after the grace period", () => {
    vi.useFakeTimers();
    const { room } = makeRoom();
    const host = room.addPlayer("A", "avatar-01", a11y, "s0");
    const other = room.addPlayer("B", "avatar-01", a11y, "s1");

    room.handlePlayerDisconnect(host.id, "s0");
    expect(host.connected).toBe(false);
    expect(room.players.has(host.id)).toBe(true);

    vi.advanceTimersByTime(TIMEOUTS.playerGraceMs);
    expect(room.players.has(host.id)).toBe(false);
    expect(room.hostId).toBe(other.id);
  });

  it("ignores the disconnect of a socket that no longer holds the seat", () => {
    const { room, events } = makeRoom();
    const player = room.addPlayer("A", "avatar-01", a11y, "old");
    room.reconnectPlayer(player.token, "new");
    events.onChange.mockClear();

    room.handlePlayerDisconnect(player.id, "old");

    expect(player.connected).toBe(true);
    expect(events.onChange).not.toHaveBeenCalled();
  });

  it("closes the room after the console grace period", () => {
    vi.useFakeTimers();
    const { room, events } = makeRoom();

    room.handleConsoleDisconnect("console-socket");
    vi.advanceTimersByTime(TIMEOUTS.consoleGraceMs);

    expect(events.onCloseRequest).toHaveBeenCalledOnce();
    expect(events.onCloseRequest).toHaveBeenCalledWith(
      room,
      "Console disconnected for too long",
    );
  });

  it("ignores the disconnect of a replaced console", () => {
    vi.useFakeTimers();
    const { room, events } = makeRoom();
    room.reconnectConsole("console-token", "new-console");

    room.handleConsoleDisconnect("console-socket");
    vi.advanceTimersByTime(TIMEOUTS.consoleGraceMs);

    expect(room.consoleConnected).toBe(true);
    expect(events.onCloseRequest).not.toHaveBeenCalled();
  });

  it("closes the room when idle, and touch() postpones it", () => {
    vi.useFakeTimers();
    const { room, events } = makeRoom();

    vi.advanceTimersByTime(TIMEOUTS.idleTimeoutMs - 1);
    room.touch();
    vi.advanceTimersByTime(TIMEOUTS.idleTimeoutMs - 1);
    expect(events.onCloseRequest).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(events.onCloseRequest).toHaveBeenCalledWith(
      room,
      "Room had no activity for too long",
    );
  });

  it("removeAll clears players and outstanding timers", () => {
    vi.useFakeTimers();
    const { room } = makeRoom();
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

const layout: Layout = {
  title: "Test",
  orientation: "any",
  components: [
    {
      type: "button",
      id: "a",
      label: "A",
      zone: "center",
      variant: "neutral",
      size: "md",
    },
  ],
};

describe("Room layouts", () => {
  it("sets the layout of every seat for 'all', and keeps it for later joiners", () => {
    const { room } = makeRoom();
    const first = room.addPlayer("Alex", "avatar-01", a11y, "s1");

    const seats = room.setLayout("all", layout);

    expect(seats).toEqual([first]);
    expect(first).toMatchObject({ layout, layoutRev: 1 });
    const late = room.addPlayer("Sam", "avatar-02", a11y, "s2");
    expect(late).toMatchObject({ layout, layoutRev: 1 });
    room.removeAll();
  });

  it("targets players by id, ignores unknown ids and duplicates", () => {
    const { room } = makeRoom();
    const alex = room.addPlayer("Alex", "avatar-01", a11y, "s1");
    const sam = room.addPlayer("Sam", "avatar-02", a11y, "s2");

    const seats = room.setLayout([alex.id, alex.id, "p_zzzz"], layout);

    expect(seats).toEqual([alex]);
    expect(alex.layoutRev).toBe(1);
    expect(sam).toMatchObject({ layout: null, layoutRev: 0 });
    expect(room.defaultLayout).toBeNull();
    room.removeAll();
  });
});

describe("Room latency", () => {
  it("reports fresh RTTs, and null once stale or disconnected", () => {
    const { room } = makeRoom();
    const alex = room.addPlayer("Alex", "avatar-01", a11y, "s1");
    const sam = room.addPlayer("Sam", "avatar-02", a11y, "s2");
    room.recordConsoleRtt(10, 1_000);
    room.recordPlayerRtt(alex.id, 30, 1_000);
    room.recordPlayerRtt(sam.id, 50, 1_000);
    room.handlePlayerDisconnect(sam.id, "s2");

    expect(room.toLatencyReport(1_000 + TIMEOUTS.rttStaleMs)).toEqual({
      console: 10,
      players: [
        { playerId: alex.id, rtt: 30 },
        { playerId: sam.id, rtt: null },
      ],
    });
    expect(room.toLatencyReport(1_001 + TIMEOUTS.rttStaleMs)).toEqual({
      console: null,
      players: [
        { playerId: alex.id, rtt: null },
        { playerId: sam.id, rtt: null },
      ],
    });
    room.removeAll();
  });

  it("does not change rev when an RTT is recorded", () => {
    const { room, events } = makeRoom();
    const alex = room.addPlayer("Alex", "avatar-01", a11y, "s1");
    const rev = room.rev;
    events.onChange.mockClear();

    room.recordPlayerRtt(alex.id, 30);
    room.recordConsoleRtt(10);

    expect(room.rev).toBe(rev);
    expect(events.onChange).not.toHaveBeenCalled();
    room.removeAll();
  });

  it("asks for a latency report every ping interval until removed", () => {
    vi.useFakeTimers();
    const { room, events } = makeRoom();

    vi.advanceTimersByTime(TIMEOUTS.rttPingIntervalMs * 2);
    expect(events.onLatencyReport).toHaveBeenCalledTimes(2);

    room.removeAll();
    vi.advanceTimersByTime(TIMEOUTS.rttPingIntervalMs * 2);
    expect(events.onLatencyReport).toHaveBeenCalledTimes(2);
  });
});

describe("Room game flow (§7)", () => {
  function roomWith(players: number) {
    const ctx = makeRoom();
    for (let i = 0; i < players; i++) {
      ctx.room.addPlayer(`P${i}`, "avatar-01", a11y, `s${i}`);
    }
    ctx.events.onChange.mockClear();
    return ctx;
  }

  function codeOf(action: () => void) {
    try {
      action();
    } catch (err) {
      if (err instanceof AppError) return err.code;
      throw err;
    }
    return null;
  }

  afterEach(() => vi.useRealTimers());

  it("selects a game of the catalog and bumps rev once", () => {
    const { room, events } = roomWith(1);
    const rev = room.rev;

    room.selectGame("solo", testGames);
    room.selectGame("solo", testGames);

    expect(room.selectedGameId).toBe("solo");
    expect(room.rev).toBe(rev + 1);
    expect(events.onChange).toHaveBeenCalledTimes(1);
    room.removeAll();
  });

  it("refuses an unknown game", () => {
    const { room } = roomWith(1);
    expect(codeOf(() => room.selectGame("nope", testGames))).toBe(
      "GAME_NOT_FOUND",
    );
    expect(room.selectedGameId).toBeNull();
    room.removeAll();
  });

  it("starts the selected game and records when", () => {
    const { room } = roomWith(2);
    room.selectGame("duo", testGames);

    room.start(testGames, 1234);

    expect(room.toRoomState()).toMatchObject({
      phase: "playing",
      selectedGameId: "duo",
      game: { id: "duo", startedAt: 1234 },
    });
    room.removeAll();
  });

  it("refuses to start without a selected game", () => {
    const { room } = roomWith(2);
    expect(codeOf(() => room.start(testGames))).toBe("NOT_ALLOWED");
    expect(room.phase).toBe("lobby");
    room.removeAll();
  });

  it("checks the seat count against the manifest", () => {
    const few = roomWith(1);
    few.room.selectGame("duo", testGames);
    expect(codeOf(() => few.room.start(testGames))).toBe("NOT_ENOUGH_PLAYERS");
    few.room.removeAll();

    const many = roomWith(4);
    many.room.selectGame("duo", testGames);
    expect(codeOf(() => many.room.start(testGames))).toBe("TOO_MANY_PLAYERS");
    expect(many.room.phase).toBe("lobby");
    many.room.removeAll();
  });

  it("counts a player in their grace period as seated", () => {
    vi.useFakeTimers();
    const { room } = roomWith(2);
    const [first] = room.players.values();
    if (!first) throw new Error("no player");
    room.handlePlayerDisconnect(first.id, first.socketId ?? "");
    room.selectGame("duo", testGames);

    expect(codeOf(() => room.start(testGames))).toBeNull();
    room.removeAll();
  });

  it("refuses to select or start while a game runs", () => {
    const { room } = roomWith(1);
    room.selectGame("solo", testGames);
    room.start(testGames);

    expect(codeOf(() => room.selectGame("duo", testGames))).toBe("NOT_ALLOWED");
    expect(codeOf(() => room.start(testGames))).toBe("NOT_ALLOWED");
    room.removeAll();
  });

  it("goes back to the lobby and keeps the selected game", () => {
    const { room } = roomWith(1);
    room.selectGame("solo", testGames);
    room.start(testGames);

    room.backToLobby();

    expect(room.toRoomState()).toMatchObject({
      phase: "lobby",
      selectedGameId: "solo",
      game: null,
      results: null,
    });
    expect(codeOf(() => room.backToLobby())).toBe("NOT_ALLOWED");
    room.removeAll();
  });
});
