import { describe, expect, it } from "vitest";
import { FakeSocketServer, joinPayload } from "../testing/fakeSocketServer";

describe("onRequest validation", () => {
  it("answers INVALID_MESSAGE with the schema issues", async () => {
    const server = new FakeSocketServer();
    const pad = server.connect("pad");

    const response = await pad.request("room:join", { code: "ABCDE" });

    expect(response).toMatchObject({
      ok: false,
      error: {
        code: "INVALID_MESSAGE",
        details: expect.arrayContaining([
          expect.objectContaining({ path: "avatarId" }),
        ]),
      },
    });
  });

  it("answers NICKNAME_INVALID when only the nickname is wrong", async () => {
    const server = new FakeSocketServer();
    const pad = server.connect("pad");

    for (const nickname of ["", "   ", "x".repeat(17), "<b>hi</b>"]) {
      expect(
        await pad.request("room:join", joinPayload("ABCDE", nickname)),
      ).toMatchObject({ ok: false, error: { code: "NICKNAME_INVALID" } });
    }
  });

  it("rejects extra keys on empty payloads and a missing payload", async () => {
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");

    expect(
      await consoleSocket.request("room:create", { extra: true }),
    ).toMatchObject({ ok: false, error: { code: "INVALID_MESSAGE" } });
    expect(await consoleSocket.request("room:create")).toMatchObject({
      ok: false,
      error: { code: "INVALID_MESSAGE" },
    });
  });

  it("drops a request sent without an ack instead of crashing", async () => {
    const server = new FakeSocketServer();
    const consoleSocket = server.connect("console");

    await expect(consoleSocket.send("room:create", {})).resolves.toBe(
      undefined,
    );
    await expect(consoleSocket.send("room:join")).resolves.toBe(undefined);
    expect(consoleSocket.received).toEqual([]);
    expect(consoleSocket.data.roomCode).toBeUndefined();
  });
});
