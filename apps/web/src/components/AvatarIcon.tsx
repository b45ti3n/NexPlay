import type { AvatarId } from "@nexplay/protocol";
import { getAvatar } from "../lib/avatars";

type AvatarIconProps = {
  avatarId: AvatarId;
};

export function AvatarIcon({ avatarId }: AvatarIconProps) {
  const avatar = getAvatar(avatarId);

  return (
    <span className="avatar" role="img" aria-label={`${avatar.label} avatar`}>
      {avatar.emoji}
    </span>
  );
}
