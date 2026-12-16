import type { InputPayload, Layout } from "@nexplay/protocol";
import { describe, expect, it } from "vitest";
import { testLayout } from "../testing/fakeSocketServer";
import { type InputContext, validateInput } from "./inputValidation";

const seat = (overrides: Partial<InputContext> = {}): InputContext => ({
  layout: testLayout as unknown as Layout,
  layoutRev: 1,
  lastSeq: null,
  ...overrides,
});

const input = (fields: Record<string, unknown>) =>
  ({ lr: 1, seq: 1, t: 0, ...fields }) as InputPayload;

describe("validateInput", () => {
  it("rejects inputs when no layout is active", () => {
    expect(
      validateInput(
        seat({ layout: null }),
        input({ type: "button", c: "a", state: "down" }),
      ),
    ).toMatchObject({ kind: "reject" });
  });

  it("rejects a component whose type does not match", () => {
    expect(
      validateInput(seat(), input({ type: "dpad", c: "a", dir: "up" })),
    ).toMatchObject({ kind: "reject" });
  });

  it("rejects diagonals on a 4-direction d-pad", () => {
    expect(
      validateInput(seat(), input({ type: "dpad", c: "pad4", dir: "up-left" })),
    ).toMatchObject({ kind: "reject" });
    expect(
      validateInput(seat(), input({ type: "dpad", c: "pad4", dir: "left" })),
    ).toMatchObject({ kind: "accept" });
  });

  it("drops continuous inputs that are not newer than the last one", () => {
    const moved = input({ type: "dpad", c: "pad4", dir: "up", seq: 3 });
    expect(validateInput(seat({ lastSeq: 3 }), moved)).toEqual({
      kind: "drop",
    });
    // Discrete inputs are never dropped for their seq.
    expect(
      validateInput(
        seat({ lastSeq: 3 }),
        input({ type: "button", c: "a", state: "up", seq: 2 }),
      ),
    ).toMatchObject({ kind: "accept" });
  });

  it("keeps a joystick vector of length 1 or less as is", () => {
    const stick = input({ type: "joystick", c: "stick", x: 0.3, y: -0.4 });
    expect(validateInput(seat(), stick)).toEqual({
      kind: "accept",
      input: stick,
    });
  });

  it("checks text length against the component", () => {
    expect(
      validateInput(
        seat(),
        input({ type: "text", c: "answer", value: "hello" }),
      ),
    ).toMatchObject({ kind: "accept" });
    expect(
      validateInput(
        seat(),
        input({ type: "text", c: "answer", value: "hello!" }),
      ),
    ).toMatchObject({ kind: "reject" });
  });

  it("checks choice ids, duplicates and min/max", () => {
    const vote = (selected: string[]) =>
      validateInput(seat(), input({ type: "choice", c: "vote", selected }));
    expect(vote(["x", "y"])).toMatchObject({ kind: "accept" });
    expect(vote([])).toMatchObject({ kind: "reject" });
    expect(vote(["x", "y", "z"])).toMatchObject({ kind: "reject" });
    expect(vote(["x", "x"])).toMatchObject({ kind: "reject" });
    expect(vote(["w"])).toMatchObject({ kind: "reject" });
  });
});
