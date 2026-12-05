import {
  type A11yPrefs,
  AVATAR_IDS,
  type AvatarId,
  LIMITS,
} from "@nexplay/protocol";
import { type FormEvent, useState } from "react";
import type { PlayerProfile } from "../realtime";

const DEFAULT_A11Y: A11yPrefs = {
  largeText: false,
  reduceFlashing: false,
  noVibration: false,
};

const A11Y_OPTIONS: { key: keyof A11yPrefs; label: string }[] = [
  { key: "largeText", label: "Large text" },
  { key: "reduceFlashing", label: "Reduced flashing" },
  { key: "noVibration", label: "No vibration" },
];

type JoinFormProps = {
  /** Prefills the fields (last profile used for this room). */
  initialProfile: PlayerProfile | null;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (profile: PlayerProfile) => void;
};

export function JoinForm({
  initialProfile,
  submitting,
  errorMessage,
  onSubmit,
}: JoinFormProps) {
  const [nickname, setNickname] = useState(initialProfile?.nickname ?? "");
  const [avatarId, setAvatarId] = useState<AvatarId>(
    initialProfile?.avatarId ?? AVATAR_IDS[0],
  );
  const [a11y, setA11y] = useState<A11yPrefs>(
    initialProfile?.a11y ?? DEFAULT_A11Y,
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!submitting) onSubmit({ nickname, avatarId, a11y });
  };

  return (
    <>
      <form className="join-form" onSubmit={submit}>
        <label htmlFor="player-nickname">Nickname</label>
        <input
          aria-describedby={errorMessage ? "join-error" : undefined}
          aria-invalid={errorMessage ? true : undefined}
          autoComplete="nickname"
          id="player-nickname"
          maxLength={LIMITS.nicknameMax}
          minLength={LIMITS.nicknameMin}
          onChange={(event) => setNickname(event.target.value)}
          pattern="[a-zA-Z0-9 _\-]+"
          required
          value={nickname}
        />
        <label htmlFor="player-avatar">Avatar</label>
        <select
          id="player-avatar"
          onChange={(event) => setAvatarId(event.target.value as AvatarId)}
          value={avatarId}
        >
          {AVATAR_IDS.map((id) => (
            <option key={id} value={id}>
              {id.replace("avatar-", "Avatar ")}
            </option>
          ))}
        </select>
        <fieldset>
          <legend>Accessibility</legend>
          {A11Y_OPTIONS.map(({ key, label }) => (
            <label key={key}>
              <input
                checked={a11y[key]}
                onChange={(event) =>
                  setA11y((current) => ({
                    ...current,
                    [key]: event.target.checked,
                  }))
                }
                type="checkbox"
              />{" "}
              {label}
            </label>
          ))}
        </fieldset>
        <button
          className="create-room-button"
          disabled={submitting}
          type="submit"
        >
          {submitting ? "Joining…" : "Join the room"}
        </button>
      </form>
      {errorMessage && (
        <p
          className="room-feedback room-feedback-error"
          id="join-error"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </>
  );
}
