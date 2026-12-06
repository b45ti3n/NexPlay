import type { AvatarId } from "@nexplay/protocol";
import { AVATAR_CHOICES, Avatar } from "../../../shared/ui/Avatar";

type AvatarPickerProps = {
  value: AvatarId;
  onChange: (avatarId: AvatarId) => void;
};

/** The 12 avatars as a radio group: arrow keys move, the chosen one is ringed. */
export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 font-display text-lg font-semibold text-ink-subtle">
        Avatar
      </legend>
      <div className="grid grid-cols-6 gap-2.5 max-[360px]:grid-cols-4">
        {AVATAR_CHOICES.map(({ id, name }) => (
          <label
            className="cursor-pointer rounded-full p-1 has-checked:ring-4 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
            key={id}
          >
            <input
              checked={value === id}
              className="sr-only"
              name="avatar"
              onChange={() => onChange(id)}
              type="radio"
              value={id}
            />
            <Avatar avatarId={id} className="aspect-square w-full" />
            <span className="sr-only">{name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
