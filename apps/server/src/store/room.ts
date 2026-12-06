import type {
  A11yPrefs,
  AvatarId,
  Player,
  PlayerId,
  RoomCode,
  RoomPhase,
  RoomState,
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
};

export type RoomEvents = {
  onChange: (room: Room) => void;
  onCloseRequest: (room: Room, reason: string | undefined) => void;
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

export class Room {
  readonly code: RoomCode;
  rev = 0;
  phase: RoomPhase = "lobby";

  consoleSocketId: string;
  readonly consoleToken: string;
  consoleConnected = true;
  consoleTimeout: NodeJS.Timeout | null = null;

  readonly players = new Map<PlayerId, PlayerSeat>();
  hostId: PlayerId | null = null;

  selectedGameId: string | null = null;
  game: { id: string; startedAt: number } | null = null;
  results: null = null;
  notice: null = null;

  idleTimeout: NodeJS.Timeout | null = null;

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
    if (player.timeout) clearTimeout(player.timeout);
    player.timeout = setTimeout(() => {
      this.removePlayer(playerId);
    }, TIMEOUTS.playerGraceMs);
    this.changed();
  }

  handleConsoleDisconnect(socketId: string) {
    if (this.consoleSocketId !== socketId || !this.consoleConnected) return;
    this.consoleConnected = false;
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    this.consoleTimeout = setTimeout(() => {
      this.events.onCloseRequest(this, "Console disconnected for too long");
    }, TIMEOUTS.consoleGraceMs);
  }

  removeAll(): void {
    if (this.idleTimeout) clearTimeout(this.idleTimeout);
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    for (const player of this.players.values()) {
      if (player.timeout) clearTimeout(player.timeout);
    }
    this.idleTimeout = null;
    this.consoleTimeout = null;
    this.players.clear();
  }

  touch() {
    if (this.idleTimeout) clearTimeout(this.idleTimeout);
    this.idleTimeout = setTimeout(() => {
      this.events.onCloseRequest(this, "Room had no activity for too long");
    }, TIMEOUTS.idleTimeoutMs);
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
