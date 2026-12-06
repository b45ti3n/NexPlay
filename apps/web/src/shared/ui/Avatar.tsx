import { AVATAR_IDS, type AvatarId, type Slot } from "@nexplay/protocol";
import type { ReactNode } from "react";
import { cx } from "./cx";

/** Each avatar: a name for screen readers and a glyph (92×92, ink). */
const AVATARS: Record<AvatarId, { name: string; glyph: ReactNode }> = {
  "avatar-01": {
    name: "Target",
    glyph: (
      <>
        <circle cx="46" cy="46" fill="none" r="21" strokeWidth="5" />
        <circle cx="46" cy="46" r="6" />
      </>
    ),
  },
  "avatar-02": { name: "Dome", glyph: <path d="M22 60a24 24 0 0 1 48 0z" /> },
  "avatar-03": {
    name: "Bars",
    glyph: (
      <>
        <rect height="32" rx="4.5" width="9" x="26" y="30" />
        <rect height="44" rx="4.5" width="9" x="41.5" y="24" />
        <rect height="32" rx="4.5" width="9" x="57" y="30" />
      </>
    ),
  },
  "avatar-04": {
    name: "Dots",
    glyph: [30, 46, 62].flatMap((y) =>
      [30, 46, 62].map((x) => <circle cx={x} cy={y} key={`${x}-${y}`} r="5" />),
    ),
  },
  "avatar-05": {
    name: "Arch",
    glyph: (
      <>
        <path d="M28 68V46a18 18 0 0 1 36 0v22z" />
        <circle className="fill-white" cx="46" cy="44" r="7" />
      </>
    ),
  },
  "avatar-06": {
    name: "Diamond",
    glyph: <path d="M46 20l26 26-26 26-26-26z" />,
  },
  "avatar-07": {
    name: "Triangle",
    glyph: <path d="M46 22l26 44H20z" strokeLinejoin="round" strokeWidth="4" />,
  },
  "avatar-08": {
    name: "Plus",
    glyph: (
      <>
        <rect height="44" rx="5" width="10" x="41" y="24" />
        <rect height="10" rx="5" width="44" x="24" y="41" />
      </>
    ),
  },
  "avatar-09": {
    name: "Wave",
    glyph: (
      <path
        d="M20 46q6.5-12 13 0t13 0 13 0 13 0"
        fill="none"
        strokeLinecap="round"
        strokeWidth="7"
      />
    ),
  },
  "avatar-10": {
    name: "Smile",
    glyph: (
      <>
        <circle cx="35" cy="38" r="6" />
        <circle cx="57" cy="38" r="6" />
        <path
          d="M32 54a16 16 0 0 0 28 0"
          fill="none"
          strokeLinecap="round"
          strokeWidth="6"
        />
      </>
    ),
  },
  "avatar-11": {
    name: "Bolt",
    glyph: <path d="M51 18L28 50h15l-4 24 25-34H48z" strokeLinejoin="round" />,
  },
  "avatar-12": {
    name: "Squares",
    glyph: (
      <>
        <rect
          fill="none"
          height="40"
          rx="10"
          strokeWidth="5"
          width="40"
          x="26"
          y="26"
        />
        <rect height="16" rx="4" width="16" x="38" y="38" />
      </>
    ),
  },
};

/** Each seat has its color; a player not seated yet is shown neutral. */
const SEAT_COLORS = [
  "bg-player-0",
  "bg-player-1",
  "bg-player-2",
  "bg-player-3",
] as const;

export function avatarName(avatarId: AvatarId): string {
  return AVATARS[avatarId].name;
}

export const AVATAR_CHOICES = AVATAR_IDS.map((id) => ({
  id,
  name: AVATARS[id].name,
}));

type AvatarProps = {
  avatarId: AvatarId;
  /** The seat gives the color; none gives the neutral lilac. */
  slot?: Slot;
  className?: string;
};

/** A colored disc with the avatar's glyph. Decorative: name it beside it. */
export function Avatar({ avatarId, slot, className }: AvatarProps) {
  const color = slot === undefined ? "bg-avatar-neutral" : SEAT_COLORS[slot];
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-grid shrink-0 place-items-center rounded-full",
        color,
        className,
      )}
    >
      <svg
        aria-hidden="true"
        className="size-full fill-on-player stroke-on-player"
        style={{ strokeWidth: 0 }}
        viewBox="0 0 92 92"
      >
        {AVATARS[avatarId].glyph}
      </svg>
    </span>
  );
}
