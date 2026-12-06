import {
  type A11yPrefs,
  AVATAR_IDS,
  type AvatarId,
  LIMITS,
  NicknameSchema,
} from "@nexplay/protocol";
import { type FormEvent, useRef, useState } from "react";
import type { PlayerProfile } from "../../../realtime";
import { Button } from "../../../shared/ui/Button";
import { Notice } from "../../../shared/ui/Notice";
import { AvatarPicker } from "./AvatarPicker";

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

const LABEL = "font-display text-lg font-semibold text-ink-muted";

const NAME_HINT = `Up to ${LIMITS.nicknameMax} characters.`;

/** What to fix in the name, or null when the server will accept it. */
function nicknameProblem(nickname: string): string | null {
  if (nickname.trim() === "") return "Enter a name.";
  if (NicknameSchema.safeParse(nickname).success) return null;
  return "Use only letters, numbers, spaces, hyphens and underscores.";
}

type JoinFormProps = {
  /** Prefills the fields (last profile used for this room). */
  initialProfile: PlayerProfile | null;
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (profile: PlayerProfile) => void;
};

/** Name, avatar and accessibility choices sent with `room:join`. */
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
  // Checked live once the field has been left or submitted, not while the
  // first letters are typed.
  const [touched, setTouched] = useState(false);
  const nicknameRef = useRef<HTMLInputElement>(null);
  const problem = touched ? nicknameProblem(nickname) : null;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (nicknameProblem(nickname)) {
      setTouched(true);
      nicknameRef.current?.focus();
      return;
    }
    onSubmit({ nickname, avatarId, a11y });
  };

  const describedBy = [
    problem ? "nickname-problem" : "nickname-hint",
    errorMessage ? "join-error" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <form className="flex flex-col gap-5.5" noValidate onSubmit={submit}>
      <div className="flex flex-col gap-2.5">
        <label className={LABEL} htmlFor="player-nickname">
          Name
        </label>
        <input
          aria-describedby={describedBy}
          aria-invalid={problem ? true : undefined}
          autoCapitalize="words"
          autoComplete="nickname"
          className="h-16 w-full rounded-full bg-card px-6.5 text-xl font-extrabold shadow-soft aria-invalid:ring-3 aria-invalid:ring-danger-ink contrast-more:ring-2 contrast-more:ring-ink"
          enterKeyHint="go"
          id="player-nickname"
          maxLength={LIMITS.nicknameMax}
          onBlur={() => setTouched(true)}
          onChange={(event) => setNickname(event.target.value)}
          ref={nicknameRef}
          required
          spellCheck={false}
          value={nickname}
        />
        {problem ? (
          <p
            className="px-6.5 font-extrabold text-danger-ink"
            id="nickname-problem"
          >
            {problem}
          </p>
        ) : (
          <p className="px-6.5 text-ink-muted" id="nickname-hint">
            {NAME_HINT}
          </p>
        )}
      </div>

      <AvatarPicker onChange={setAvatarId} value={avatarId} />

      <fieldset className="flex flex-col gap-2.5">
        <legend className={`${LABEL} mb-2.5`}>Accessibility</legend>
        <div className="flex flex-wrap gap-2.5">
          {A11Y_OPTIONS.map(({ key, label }) => (
            <label
              className="flex cursor-pointer items-center gap-2.5 rounded-full bg-card px-4 py-2.5 font-extrabold shadow-soft has-checked:bg-blob-mint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              key={key}
            >
              <input
                checked={a11y[key]}
                className="size-5 accent-ink"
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
        </div>
      </fieldset>

      {errorMessage && (
        <div id="join-error">
          <Notice role="alert" tone="error">
            {errorMessage}
          </Notice>
        </div>
      )}

      <Button
        className="mt-2 w-full"
        disabled={submitting}
        size="lg"
        type="submit"
        variant="primary"
      >
        {submitting ? "Joining…" : "Join room"}
      </Button>
    </form>
  );
}
