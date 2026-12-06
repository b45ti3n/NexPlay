import { ROOM_CODE_LENGTH, RoomCodeSchema } from "@nexplay/protocol";
import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { paths } from "../../../shared/routing/paths";
import { Button } from "../../../shared/ui/Button";

/**
 * "Have a code?": for someone on a phone who did not scan the QR code. It only
 * opens the pad page; the server checks the code when the player joins.
 */
export function JoinCodeForm() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = RoomCodeSchema.safeParse(code);
    if (parsed.success) navigate(paths.pad(parsed.data));
    else setInvalid(true);
  };

  return (
    <form className="flex flex-col gap-1.5" noValidate onSubmit={submit}>
      <label
        className="pl-2.5 text-[0.9375rem] font-extrabold text-ink-muted"
        htmlFor="room-code"
      >
        Have a code?
      </label>
      <div className="flex gap-2.5">
        <input
          aria-describedby={invalid ? "room-code-error" : undefined}
          aria-invalid={invalid || undefined}
          autoCapitalize="characters"
          autoComplete="off"
          className="h-19 w-44 rounded-full bg-card text-center font-display text-[1.875rem] font-bold tracking-[0.2em] uppercase shadow-soft placeholder:text-ink-subtle"
          id="room-code"
          maxLength={ROOM_CODE_LENGTH}
          onChange={(event) => {
            setCode(event.target.value);
            setInvalid(false);
          }}
          placeholder="CODE"
          spellCheck={false}
          value={code}
        />
        <Button size="lg" type="submit" className="px-7 text-2xl">
          Join
        </Button>
      </div>
      {invalid && (
        <p
          className="pl-2.5 text-[0.9375rem] font-extrabold text-danger-ink"
          id="room-code-error"
        >
          Enter the {ROOM_CODE_LENGTH}-character code shown on the big screen.
        </p>
      )}
    </form>
  );
}
