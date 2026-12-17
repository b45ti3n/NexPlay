import type {
  A11yPrefs,
  AvatarId,
  InputPayload,
  Layout,
  Player,
  PlayerId,
  RoomCode,
  RoomPhase,
  RoomState,
  RttReportPayload,
  Slot,
} from "@nexplay/protocol";
import { LIMITS, TIMEOUTS } from "@nexplay/protocol";
import { AppError } from "../errors.js";
import {
  generatePlayerId,
  generatePlayerToken,
  generateUnique,
  verifySecretToken,
} from "../helpers/codeGenerator.js";
import { type InputVerdict, validateInput } from "./inputValidation.js";

export type PlayerSeat = {
  id: PlayerId;
  slot: Slot;
  nickname: string;
  avatarId: AvatarId;
  connected: boolean;
  a11y: A11yPrefs;
  token: string;
  socketId: string | null;
  timeout: NodeJS.Timeout | null;
  /** Last RTT the pad reported, with the server time it arrived (§10). */
  rtt: RttSample | null;
  /** Active controller layout and its per-player revision (§8). */
  layout: Layout | null;
  layoutRev: number;
  /** `seq` of the last forwarded input, reset on reconnection (§9). */
  lastSeq: number | null;
};

export type RttSample = { value: number; at: number };

export type RoomEvents = {
  onChange: (room: Room) => void;
  onCloseRequest: (room: Room, reason: string | undefined) => void;
  /** Every `rttPingIntervalMs`: time to send `rtt:report` to the console. */
  onLatencyReport: (room: Room) => void;
};

export type PlayerReconnection = {
  player: PlayerSeat;
  replacedSocketId: string | null;
};

export function mapSeatsToPlayers(
  seats: ReadonlyMap<PlayerId, PlayerSeat>,
  hostId: PlayerId | null,
): Player[] {
  return Array.from(seats.values(), (seat) => ({
    id: seat.id,
    slot: seat.slot,
    nickname: seat.nickname,
    avatarId: seat.avatarId,
    connected: seat.connected,
    isHost: seat.id === hostId,
    a11y: seat.a11y,
  }));
}

function freshRtt(sample: RttSample | null, now: number): number | null {
  if (!sample || now - sample.at > TIMEOUTS.rttStaleMs) return null;
  return sample.value;
}

export class Room {
  readonly code: RoomCode;
  rev = 0;
  phase: RoomPhase = "lobby";

  consoleSocketId: string;
  readonly consoleToken: string;
  consoleConnected = true;
  consoleTimeout: NodeJS.Timeout | null = null;
  consoleRtt: RttSample | null = null;

  readonly players = new Map<PlayerId, PlayerSeat>();
  hostId: PlayerId | null = null;

  selectedGameId: string | null = null;
  game: { id: string; startedAt: number } | null = null;
  results: null = null;
  notice: RoomState["notice"] = null;

  /** Last layout sent to `all`: the one a newly seated player gets. */
  defaultLayout: Layout | null = null;

  idleTimeout: NodeJS.Timeout | null = null;
  private latencyTimer: NodeJS.Timeout | null;

  private readonly events: RoomEvents;

  constructor(
    code: RoomCode,
    consoleSocketId: string,
    consoleToken: string,
    events: RoomEvents,
  ) {
    this.code = code;
    this.consoleSocketId = consoleSocketId;
    this.consoleToken = consoleToken;
    this.events = events;
    this.touch();
    this.latencyTimer = setInterval(
      () => this.events.onLatencyReport(this),
      TIMEOUTS.rttPingIntervalMs,
    );
    this.latencyTimer.unref?.();
  }

  addPlayer(
    nickname: string,
    avatarId: AvatarId,
    a11y: A11yPrefs,
    socketId: string,
  ): PlayerSeat {
    const occupiedSlots = new Set(
      [...this.players.values()].map((seat) => seat.slot),
    );
    if (occupiedSlots.size >= LIMITS.maxPlayers) {
      throw new AppError("ROOM_FULL");
    }
    if (this.isNicknameTaken(nickname)) {
      throw new AppError("NICKNAME_TAKEN");
    }
    const slot = [0, 1, 2, 3].find(
      (candidate) => !occupiedSlots.has(candidate),
    ) as Slot;

    const player: PlayerSeat = {
      id: generateUnique(generatePlayerId, (c) => this.players.has(c)),
      slot,
      nickname,
      avatarId,
      connected: true,
      a11y,
      token: generatePlayerToken(),
      socketId,
      timeout: null,
      rtt: null,
      layout: this.defaultLayout,
      layoutRev: this.defaultLayout ? 1 : 0,
      lastSeq: null,
    };
    this.players.set(player.id, player);
    if (this.hostId === null) {
      this.hostId = player.id;
    }
    this.changed();
    return player;
  }

  reconnectPlayer(token: string, socketId: string): PlayerReconnection {
    const player = Array.from(this.players.values()).find((p) =>
      verifySecretToken(p.token, token),
    );
    if (!player) {
      throw new AppError("UNKNOWN_TOKEN");
    }
    const replacedSocketId =
      player.connected && player.socketId !== socketId ? player.socketId : null;

    if (player.timeout) clearTimeout(player.timeout);
    player.timeout = null;
    player.connected = true;
    player.socketId = socketId;
    // A reloaded pad counts `seq` from 0 again.
    player.lastSeq = null;
    player.rtt = null;
    this.changed();
    return { player, replacedSocketId };
  }

  reconnectConsole(token: string, socketId: string): string | null {
    if (!verifySecretToken(this.consoleToken, token)) {
      throw new AppError("UNKNOWN_TOKEN");
    }
    const replacedSocketId =
      this.consoleConnected && this.consoleSocketId !== socketId
        ? this.consoleSocketId
        : null;

    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    this.consoleTimeout = null;
    this.consoleSocketId = socketId;
    this.consoleConnected = true;
    this.consoleRtt = null;
    return replacedSocketId;
  }

  removePlayer(playerId: PlayerId) {
    const player = this.players.get(playerId);
    if (!player) return;
    if (player.timeout) clearTimeout(player.timeout);
    this.players.delete(playerId);
    if (this.hostId === playerId) {
      this.hostId = this.lowestSlotPlayerId();
    }
    this.changed();
  }

  handlePlayerDisconnect(playerId: PlayerId, socketId: string) {
    const player = this.players.get(playerId);
    if (!player || player.socketId !== socketId || !player.connected) return;
    player.connected = false;
    player.rtt = null;
    if (player.timeout) clearTimeout(player.timeout);
    player.timeout = setTimeout(() => {
      this.removePlayer(playerId);
    }, TIMEOUTS.playerGraceMs);
    this.changed();
  }

  handleConsoleDisconnect(socketId: string) {
    if (this.consoleSocketId !== socketId || !this.consoleConnected) return;
    this.consoleConnected = false;
    this.consoleRtt = null;
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    this.consoleTimeout = setTimeout(() => {
      this.events.onCloseRequest(this, "Console disconnected for too long");
    }, TIMEOUTS.consoleGraceMs);
  }

  removeAll(): void {
    if (this.idleTimeout) clearTimeout(this.idleTimeout);
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    if (this.latencyTimer) clearInterval(this.latencyTimer);
    this.latencyTimer = null;
    for (const player of this.players.values()) {
      if (player.timeout) clearTimeout(player.timeout);
    }
    this.idleTimeout = null;
    this.consoleTimeout = null;
    this.players.clear();
  }

  /**
   * Sets the layout of `target` and bumps each seat's `layoutRev`. Unknown
   * player ids are ignored. Returns the seats that got the layout.
   */
  setLayout(target: "all" | PlayerId[], layout: Layout): PlayerSeat[] {
    if (target === "all") this.defaultLayout = layout;
    const seats =
      target === "all"
        ? [...this.players.values()]
        : [...new Set(target)].flatMap((id) => this.players.get(id) ?? []);
    for (const seat of seats) {
      seat.layout = layout;
      seat.layoutRev++;
    }
    return seats;
  }

  /**
   * Checks an input from a connected seat against its layout (§9) and
   * remembers its `seq` when it is accepted. Never changes `rev`.
   */
  handleInput(playerId: PlayerId, input: InputPayload): InputVerdict {
    const seat = this.players.get(playerId);
    if (!seat?.connected) return { kind: "drop" };
    const verdict = validateInput(seat, input);
    if (verdict.kind === "accept") {
      seat.lastSeq = Math.max(seat.lastSeq ?? input.seq, input.seq);
    }
    return verdict;
  }

  /** Latency never changes `rev`: it is not part of `room:state`. */
  recordPlayerRtt(playerId: PlayerId, rtt: number, now = Date.now()) {
    const player = this.players.get(playerId);
    if (player?.connected) player.rtt = { value: rtt, at: now };
  }

  recordConsoleRtt(rtt: number, now = Date.now()) {
    if (this.consoleConnected) this.consoleRtt = { value: rtt, at: now };
  }

  toLatencyReport(now = Date.now()): RttReportPayload {
    return {
      console: this.consoleConnected ? freshRtt(this.consoleRtt, now) : null,
      players: Array.from(this.players.values(), (seat) => ({
        playerId: seat.id,
        rtt: seat.connected ? freshRtt(seat.rtt, now) : null,
      })),
    };
  }

  touch() {
    if (this.idleTimeout) clearTimeout(this.idleTimeout);
    this.idleTimeout = setTimeout(() => {
      this.events.onCloseRequest(this, "Room had no activity for too long");
    }, TIMEOUTS.idleTimeoutMs);
  }

  /** `host:command selectGame` (§7): only between games. */
  selectGame(gameId: string) {
    if (this.phase === "playing" || this.phase === "paused") {
      throw new AppError("NOT_ALLOWED", "A game is already running.");
    }
    this.selectedGameId = gameId;
    this.notice = null;
    this.changed();
  }

  /** `host:command start` (§7): starts the selected game from the lobby. */
  startGame() {
    if (this.phase !== "lobby") {
      throw new AppError("NOT_ALLOWED", "A game is already running.");
    }
    if (!this.selectedGameId) {
      throw new AppError("GAME_NOT_FOUND", "No game is selected.");
    }
    this.phase = "playing";
    this.game = { id: this.selectedGameId, startedAt: Date.now() };
    this.notice = null;
    this.changed();
  }

  /** `host:command backToLobby` (§7): ends the game, players keep their seats. */
  backToLobby() {
    if (this.phase === "lobby") return;
    this.endGame(null);
  }

  /** `game:crashed` (§14): back to the lobby, with a notice for the console. */
  crashGame() {
    if (this.phase !== "playing" && this.phase !== "paused") return;
    this.endGame("GAME_CRASHED");
  }

  private endGame(notice: RoomState["notice"]) {
    this.phase = "lobby";
    this.game = null;
    this.results = null;
    this.notice = notice;
    // The next game sends its own layout: newcomers must not get this one.
    this.defaultLayout = null;
    this.changed();
  }

  toRoomState(): RoomState {
    return {
      code: this.code,
      game: this.game,
      hostId: this.hostId,
      notice: this.notice,
      phase: this.phase,
      players: mapSeatsToPlayers(this.players, this.hostId),
      results: this.results,
      rev: this.rev,
      selectedGameId: this.selectedGameId,
    };
  }

  private isNicknameTaken(nickname: string): boolean {
    const wanted = nickname.toLocaleLowerCase();
    return Array.from(this.players.values()).some(
      (p) => p.nickname.toLocaleLowerCase() === wanted,
    );
  }

  private lowestSlotPlayerId(): PlayerId | null {
    let lowest: PlayerSeat | null = null;
    for (const seat of this.players.values()) {
      if (!lowest || seat.slot < lowest.slot) lowest = seat;
    }
    return lowest?.id ?? null;
  }

  private changed() {
    this.rev++;
    this.events.onChange(this);
  }
}
