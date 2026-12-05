import {
  type A11yPrefs,
  AVATAR_IDS,
  type AvatarId,
  LIMITS,
} from "@nexplay/protocol";
import { type FormEvent, useState } from "react";
import type { PlayerProfile } from "../../../realtime";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";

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

const LABEL = "font-semibold text-ink-soft";
const FIELD =
  "min-h-12 rounded-lg border border-line-control bg-field px-3 py-2.5 text-ink";

type JoinFormProps = {
  /** Prefills the fields (last profile used for this room). */
  initialProfile: PlayerProfile | null;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (profile: PlayerProfile) => void;
};

/** Nickname, avatar and accessibility choices sent with `room:join`. */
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
      <form
        className="mx-auto grid w-full max-w-110 gap-3 text-left"
        onSubmit={submit}
      >
        <label className={LABEL} htmlFor="player-nickname">
          Nickname
        </label>
        <input
          aria-describedby={errorMessage ? "join-error" : undefined}
          aria-invalid={errorMessage ? true : undefined}
          autoComplete="nickname"
          className={FIELD}
          id="player-nickname"
          maxLength={LIMITS.nicknameMax}
          minLength={LIMITS.nicknameMin}
          onChange={(event) => setNickname(event.target.value)}
          pattern="[a-zA-Z0-9 _\-]+"
          required
          value={nickname}
        />
        <label className={LABEL} htmlFor="player-avatar">
          Avatar
        </label>
        <select
          className={FIELD}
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
        <fieldset className="my-2 grid gap-2.5 rounded-lg border border-line-strong p-3.5">
          <legend className={LABEL}>Accessibility</legend>
          {A11Y_OPTIONS.map(({ key, label }) => (
            <label
              className="flex items-center gap-2.5 text-ink-soft"
              key={key}
            >
              <input
                checked={a11y[key]}
                onChange={(event) =>
                  setA11y((current) => ({
                    ...current,
                    [key]: event.target.checked,
                  }))
                }
                type="checkbox"
              />
              {label}
            </label>
          ))}
        </fieldset>
        <Button disabled={submitting} type="submit" variant="primary">
          {submitting ? "Joining…" : "Join the room"}
        </Button>
      </form>
      {errorMessage && (
        <div className="mx-auto mt-5 max-w-110" id="join-error">
          <Notice role="alert" tone="error">
            {errorMessage}
          </Notice>
        </div>
      )}
    </>
  );
}
