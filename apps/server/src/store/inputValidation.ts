import type { Component, InputPayload, Layout } from "@nexplay/protocol";

/** What the server does with an input (§9). */
export type InputVerdict =
  /** Forward it, possibly normalized (joystick clamped). */
  | { kind: "accept"; input: InputPayload }
  /** Expected race (old layout, out-of-order continuous input): ignore silently. */
  | { kind: "drop" }
  /** The pad sent something its layout does not allow: answer NOT_ALLOWED. */
  | { kind: "reject"; message: string };

/** The part of a seat the checks need. */
export type InputContext = {
  layout: Layout | null;
  layoutRev: number;
  lastSeq: number | null;
};

const DIAGONALS = new Set(["up-left", "up-right", "down-left", "down-right"]);

const reject = (message: string): InputVerdict => ({ kind: "reject", message });

function isContinuous(input: InputPayload): boolean {
  return input.type === "joystick" || input.type === "dpad";
}

/** Value checks of §9, once the component is known to match the type. */
function checkValue(input: InputPayload, component: Component): InputVerdict {
  if (input.type === "dpad" && component.type === "dpad") {
    if (component.directions === 4 && DIAGONALS.has(input.dir)) {
      return reject("This d-pad has no diagonals.");
    }
  }
  if (input.type === "joystick") {
    const length = Math.hypot(input.x, input.y);
    if (length > 1) {
      return {
        kind: "accept",
        input: { ...input, x: input.x / length, y: input.y / length },
      };
    }
  }
  if (input.type === "text" && component.type === "text") {
    if (input.value.length > component.maxLength) {
      return reject(`Text is limited to ${component.maxLength} characters.`);
    }
    // TODO(text filter): mask profanity and set `filtered` (§9).
  }
  if (input.type === "choice" && component.type === "choice") {
    const known = new Set(component.options.map((option) => option.id));
    const selected = new Set(input.selected);
    if (selected.size !== input.selected.length) {
      return reject("A choice was selected twice.");
    }
    if (!input.selected.every((id) => known.has(id))) {
      return reject("Unknown choice.");
    }
    if (selected.size < component.min || selected.size > component.max) {
      return reject(
        `Select between ${component.min} and ${component.max} choices.`,
      );
    }
  }
  return { kind: "accept", input };
}

/**
 * Checks an input against the seat's active layout (§9). Pure: the caller
 * updates `lastSeq` when the input is accepted.
 *
 * TODO(phases): restrict inputs to the game phases once host:start exists.
 */
export function validateInput(
  seat: InputContext,
  input: InputPayload,
): InputVerdict {
  if (!seat.layout) return reject("No controller layout is active.");
  // Sent just before a layout switch: expected, dropped silently.
  if (input.lr !== seat.layoutRev) return { kind: "drop" };

  const component = seat.layout.components.find((c) => c.id === input.c);
  if (!component) return reject(`Unknown component "${input.c}".`);
  if (component.type !== input.type) {
    return reject(`Component "${input.c}" is not a ${input.type}.`);
  }
  if (
    isContinuous(input) &&
    seat.lastSeq !== null &&
    input.seq <= seat.lastSeq
  ) {
    return { kind: "drop" };
  }
  return checkValue(input, component);
}
