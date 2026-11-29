import type { AvatarId } from "@nexplay/protocol";

export const AVATARS: { id: AvatarId; label: string; emoji: string }[] = [
  { id: "avatar-01", label: "Fox", emoji: "🦊" },
  { id: "avatar-02", label: "Panda", emoji: "🐼" },
  { id: "avatar-03", label: "Cat", emoji: "🐱" },
  { id: "avatar-04", label: "Bear", emoji: "🐻" },
  { id: "avatar-05", label: "Rabbit", emoji: "🐰" },
  { id: "avatar-06", label: "Penguin", emoji: "🐧" },
  { id: "avatar-07", label: "Koala", emoji: "🐨" },
  { id: "avatar-08", label: "Lion", emoji: "🦁" },
  { id: "avatar-09", label: "Frog", emoji: "🐸" },
  { id: "avatar-10", label: "Owl", emoji: "🦉" },
  { id: "avatar-11", label: "Unicorn", emoji: "🦄" },
  { id: "avatar-12", label: "Dinosaur", emoji: "🦖" },
];

export function getAvatar(avatarId: AvatarId) {
  return AVATARS.find((avatar) => avatar.id === avatarId) ?? AVATARS[0];
}
