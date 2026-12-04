import { PLAYER_ID_ALPHABET, PLAYER_ID_SUFFIX_LENGTH, PlayerId, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, ROOM_CODE_REGEX, RoomCode, SecretToken } from '@nexplay/protocol';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

declare const brand: unique symbol;
type Brand<T, TBrand extends string> = T & { readonly [brand]: TBrand };

export function generateRoomCode(): RoomCode {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
  }
  return code as RoomCode;
}

export function normalizeRoomCode(input: string): RoomCode | null {
  const normalized = input.trim().toUpperCase();
  return ROOM_CODE_REGEX.test(normalized) ? (normalized as RoomCode) : null;
}

export function generatePlayerId(): PlayerId {
  let suffix = '';
  for (let i = 0; i < PLAYER_ID_SUFFIX_LENGTH; i++) {
    suffix += PLAYER_ID_ALPHABET[randomInt(PLAYER_ID_ALPHABET.length)];
  }
  return `p_${suffix}` as PlayerId;
}

function generate128BitSecret(): string {
  return randomBytes(16).toString('base64url');
}

export function generatePlayerToken(): SecretToken {
  return generate128BitSecret() as SecretToken;
}

export function generateConsoleToken(): SecretToken {
  return generate128BitSecret() as SecretToken;
}

export function verifySecretToken(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function generateUnique<T>(
  generate: () => T,
  isTaken: (candidate: T) => boolean,
  maxAttempts = 10
): T {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidate = generate();
    if (!isTaken(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Failed to generate unique ID after ${maxAttempts} attempts`);
}
