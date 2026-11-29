import type { Ack, RoomCreateAckData } from "@nexplay/protocol";
import { useState } from "react";
import { InlineMessage } from "../components/InlineMessage";
import { getErrorMessage } from "../lib/errorMessage";
import { saveConsoleToken } from "../lib/sessionStorage";
import { connectSocket, createNexPlaySocket } from "../socket";

export function HomePage() {
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function createRoom() {
    setCreating(true);
    setError("");
    const socket = createNexPlaySocket("console");
    try {
      await connectSocket(socket);
      const response = await new Promise<Ack<RoomCreateAckData>>((resolve) => {
        socket.emit("room:create", {}, resolve);
      });
      if (!response.ok) {
        setError(response.error.message);
        return;
      }
      saveConsoleToken(response.data.code, response.data.consoleToken);
      window.location.assign(`/room/${response.data.code}`);
    } catch (connectionError) {
      setError(getErrorMessage(connectionError));
    } finally {
      socket.disconnect();
      setCreating(false);
    }
  }

  return (
    <main className="page-shell home-shell">
      <section className="home-card">
        <div className="brand-mark" aria-hidden="true">
          N
        </div>
        <p className="eyebrow">Your living room, ready to play</p>
        <h1>NexPlay</h1>
        <p className="intro">
          Turn your screen into a console and let everyone join with a phone.
        </p>
        <button
          className="primary-button create-button"
          onClick={createRoom}
          disabled={creating}
          type="button"
        >
          {creating ? "Connecting…" : "Create a room"}
        </button>
        {creating && <InlineMessage>Connecting to NexPlay…</InlineMessage>}
        {error && <InlineMessage variant="error">{error}</InlineMessage>}
        <p className="home-footnote">
          Players can join by scanning the room QR code.
        </p>
      </section>
    </main>
  );
}
