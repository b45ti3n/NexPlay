import type { RoomState } from "@nexplay/protocol";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { BrandHeader } from "../components/BrandHeader";
import { InlineMessage } from "../components/InlineMessage";
import { PlayerList } from "../components/PlayerList";
import { getErrorMessage } from "../lib/errorMessage";
import { clearConsoleToken, getConsoleToken } from "../lib/sessionStorage";
import { createNexPlaySocket, type NexPlaySocket } from "../socket";

type ConsoleRoomPageProps = {
  code: string;
};

export function ConsoleRoomPage({ code }: ConsoleRoomPageProps) {
  const [state, setState] = useState<RoomState | null>(null);
  const [connection, setConnection] = useState("Connecting to room…");
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  const socketRef = useRef<NexPlaySocket | null>(null);

  useEffect(() => {
    const socket = createNexPlaySocket("console");
    socketRef.current = socket;
    const token = getConsoleToken(code);
    if (!token) {
      setError(
        "This console session is missing. Create a new room to continue.",
      );
      return () => {
        socket.disconnect();
        socketRef.current = null;
      };
    }

    const onConnect = () => {
      setConnection("Connected");
      socket.emit("room:resume", { code, consoleToken: token }, (response) => {
        if (!response.ok) {
          setError(response.error.message);
          return;
        }
        setState(response.data.state);
        setError("");
      });
    };
    const onState = (nextState: RoomState) => {
      setState((current) =>
        !current || nextState.rev >= current.rev ? nextState : current,
      );
    };
    const onClosed = () => {
      clearConsoleToken(code);
      setClosed(true);
    };
    const onDisconnect = () => setConnection("Connection lost. Reconnecting…");
    const onConnectError = (connectionError: Error) =>
      setError(getErrorMessage(connectionError));

    socket.on("connect", onConnect);
    socket.on("room:state", onState);
    socket.on("room:closed", onClosed);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.connect();

    return () => {
      socket.disconnect();
      socket.off("connect", onConnect);
      socket.off("room:state", onState);
      socket.off("room:closed", onClosed);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socketRef.current = null;
    };
  }, [code]);

  function closeRoom(socket: NexPlaySocket) {
    socket.emit("room:close", {}, (response) => {
      if (!response.ok) {
        setError(response.error.message);
        return;
      }
      clearConsoleToken(code);
      window.location.assign("/");
    });
  }

  const joinUrl = `${window.location.origin}/c/${code}`;

  return (
    <main className="page-shell room-shell">
      <BrandHeader
        status={error ? "Needs attention" : connection}
        attention={Boolean(error)}
      />
      <section className="room-layout">
        <div className="room-main">
          <p className="eyebrow">Room lobby</p>
          <h1>Ready when you are</h1>
          <p className="intro">
            Scan the QR code or enter this room code on your phone.
          </p>
          <p className="room-code">
            <span className="sr-only">Room code </span>
            {code}
          </p>
          <div className="qr-card">
            <QRCodeSVG
              value={joinUrl}
              size={176}
              level="M"
              title="Scan to join this room"
            />
            <div>
              <p className="qr-title">Join on your phone</p>
              <a className="join-link" href={joinUrl}>
                {joinUrl}
              </a>
            </div>
          </div>
          {error && <InlineMessage variant="error">{error}</InlineMessage>}
          {closed && (
            <div className="closed-panel" role="alert">
              <h2>This room has closed</h2>
              <p>Create a new room to play again.</p>
              <button
                className="primary-button"
                onClick={() => window.location.assign("/")}
                type="button"
              >
                Back to home
              </button>
            </div>
          )}
          <button
            className="text-button"
            type="button"
            onClick={() => {
              const socket = socketRef.current;
              if (!socket?.connected) {
                setError(
                  "The console is disconnected and cannot close the room yet.",
                );
                return;
              }
              closeRoom(socket);
            }}
            disabled={!state || closed}
          >
            Close room
          </button>
        </div>
        <aside className="room-sidebar">
          <p className="connection-note">
            {connection}. You can leave this screen open while players join.
          </p>
          {state ? (
            <PlayerList state={state} />
          ) : (
            <section className="player-panel" aria-labelledby="players-title">
              <h2 id="players-title">Players</h2>
              <p className="empty-players">{error || connection}</p>
            </section>
          )}
        </aside>
      </section>
    </main>
  );
}
