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

  consoleSocketId: string | null;
  readonly consoleToken: string;
  consoleConnected: boolean = true;
  consoleTimeout: NodeJS.Timeout | null = null;

  readonly players = new Map<PlayerId, PlayerSeat>();
  hostId: PlayerId | null = null;

  selectedGameId: string | null = null;
  game: { id: string; startedAt: number } | null = null;
  results: null = null;
  notice: null = null;

  idleTimeout: NodeJS.Timeout | null = null;

  onCloseRequest: (room: Room, reason: string | undefined) => void;

  constructor(
    code: string,
    consoleSocketId: string,
    onCloseRequest: (room: Room, reason: string | undefined) => void,
    consoleToken: string,
  ) {
    this.code = code;
    this.consoleSocketId = consoleSocketId;
    this.consoleToken = consoleToken;
    this.onCloseRequest = onCloseRequest;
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
    const slot = [0, 1, 2, 3].find(
      (candidate) => !occupiedSlots.has(candidate),
    ) as Slot;

    const id = generateUnique(generatePlayerId, (c) => this.players.has(c));
    const token = generatePlayerToken();

    const duplicatePlayer = Array.from(this.players.values()).find(
      (p) => p.nickname === nickname,
    );
    if (duplicatePlayer) {
      throw new AppError("NICKNAME_TAKEN");
    }

    const player: PlayerSeat = {
      id,
      slot,
      nickname,
      avatarId,
      connected: true,
      a11y,
      token,
      socketId,
      timeout: null,
    };
    if (this.players.size === 0) {
      this.hostId = id;
    }
    this.players.set(id, player);

    return player;
  }

  reconnectPlayer(token: string, socketId: string): PlayerSeat {
    const player = Array.from(this.players.values()).find((p) =>
      verifySecretToken(p.token, token),
    );
    if (!player) {
      throw new AppError("UNKNOWN_TOKEN");
    }
    player.connected = true;
    if (player.timeout) {
      clearTimeout(player.timeout);
    }
    player.timeout = null;
    player.socketId = socketId;

    return player;
  }

  reconnectConsole(token: string, socketId: string) {
    if (this.consoleConnected) return;
    if (!verifySecretToken(this.consoleToken, token)) {
      throw new AppError("UNKNOWN_TOKEN");
    }
    if (this.consoleTimeout) {
      clearTimeout(this.consoleTimeout);
    }
    this.consoleTimeout = null;
    this.consoleSocketId = socketId;
    this.consoleConnected = true;
  }

  removePlayer(playerId: string) {
    const player = this.players.get(playerId);
    if (!player) return;
    if (player.timeout) {
      clearTimeout(player.timeout);
    }
    this.players.delete(playerId);
  }

  handlePlayerDisconnect(playerId: string) {
    const player = this.players.get(playerId);
    if (!player) return;
    player.connected = false;
    if (player.timeout) clearTimeout(player.timeout);
    player.timeout = setTimeout(() => {
      this.removePlayer(playerId);
    }, TIMEOUTS.playerGraceMs);
  }

  handleConsoleDisconnect() {
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    this.consoleConnected = false;
    this.consoleTimeout = setTimeout(() => {
      this.onCloseRequest(this, "Console disconnected for too long");
    }, TIMEOUTS.consoleGraceMs);
  }

  removeAll(): void {
    if (this.idleTimeout) clearTimeout(this.idleTimeout);
    if (this.consoleTimeout) clearTimeout(this.consoleTimeout);
    for (const player of this.players.values()) {
      if (player.timeout) clearTimeout(player.timeout);
    }
    this.players.clear();
  }

  touch() {
    if (this.idleTimeout) {
      clearTimeout(this.idleTimeout);
    }
    this.idleTimeout = setTimeout(() => {
      this.onCloseRequest(this, "Room had no activity for too long");
    }, TIMEOUTS.idleTimeoutMs);
  }

  bumpRevision() {
    this.rev++;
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
}
