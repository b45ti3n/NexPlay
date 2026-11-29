import type { AvatarId } from "@nexplay/protocol";

function consoleKey(code: string) {
  return `nexplay:console:${code}`;
}

function playerKey(code: string, field: "token" | "nickname" | "avatar") {
  return `nexplay:pad:${code}:${field}`;
}

export function getConsoleToken(code: string) {
  return sessionStorage.getItem(consoleKey(code));
}

export function saveConsoleToken(code: string, token: string) {
  sessionStorage.setItem(consoleKey(code), token);
}

export function clearConsoleToken(code: string) {
  sessionStorage.removeItem(consoleKey(code));
}

export function getPadToken(code: string) {
  return sessionStorage.getItem(playerKey(code, "token"));
}

export function getPadNickname(code: string) {
  return sessionStorage.getItem(playerKey(code, "nickname"));
}

export function getPadAvatar(code: string) {
  return sessionStorage.getItem(playerKey(code, "avatar"));
}

export function savePadProfile(
  code: string,
  profile: {
    token: string;
    nickname: string;
    avatarId: AvatarId;
  },
) {
  sessionStorage.setItem(playerKey(code, "token"), profile.token);
  sessionStorage.setItem(playerKey(code, "nickname"), profile.nickname);
  sessionStorage.setItem(playerKey(code, "avatar"), profile.avatarId);
}

export function clearPadToken(code: string) {
  sessionStorage.removeItem(playerKey(code, "token"));
}
