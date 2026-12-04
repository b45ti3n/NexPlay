import {
  type Ack,
  AVATAR_IDS,
  type AvatarId,
  type RoomCode,
  type RoomJoinAckData,
} from "@nexplay/protocol";
import { useEffect, useRef, useState } from "react";
import { AccessibilityLink } from "../components/AccessibilityLink";
import { BrandLogo } from "../components/BrandLogo";
import { FullscreenButton } from "../components/FullscreenButton";
import type { NexPlaySocket } from "../socket";
import { connectSocket, createNexPlaySocket } from "../socket";

type SavedPlayerSession = {
  token: string;
  nickname: string;
  avatarId: AvatarId;
  a11y: { largeText: boolean; reduceFlashing: boolean; noVibration: boolean };
};

const defaultA11y = {
  largeText: false,
  reduceFlashing: false,
  noVibration: false,
};

function storageKey(code: RoomCode) {
  return `nexplay:pad:${code}`;
}

function loadSavedSession(code: RoomCode): SavedPlayerSession | null {
  try {
    const saved = localStorage.getItem(storageKey(code));
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("token" in parsed) ||
      typeof parsed.token !== "string" ||
      !("nickname" in parsed) ||
      typeof parsed.nickname !== "string" ||
      !("avatarId" in parsed) ||
      typeof parsed.avatarId !== "string" ||
      !AVATAR_IDS.includes(parsed.avatarId as AvatarId) ||
      !("a11y" in parsed) ||
      typeof parsed.a11y !== "object" ||
      parsed.a11y === null
    ) {
      return null;
    }
    return parsed as SavedPlayerSession;
  } catch {
    return null;
  }
}

function joinRoom(
  socket: NexPlaySocket,
  code: RoomCode,
  player: Omit<SavedPlayerSession, "token"> & { token?: string },
): Promise<Ack<RoomJoinAckData>> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("Le serveur ne répond pas.")),
      5000,
    );
    socket.emit(
      "room:join",
      {
        code,
        nickname: player.nickname,
        avatarId: player.avatarId,
        a11y: player.a11y,
        ...(player.token ? { token: player.token } : {}),
      },
      (response) => {
        window.clearTimeout(timeout);
        resolve(response);
      },
    );
  });
}

type JoinRoomPageProps = { code: RoomCode };

export function JoinRoomPage({ code }: JoinRoomPageProps) {
  const [nickname, setNickname] = useState("");
  const [avatarId, setAvatarId] = useState<AvatarId>(AVATAR_IDS[0]);
  const [a11y, setA11y] = useState(defaultA11y);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [playerName, setPlayerName] = useState<string | null>(null);
  const [connection, setConnection] = useState<
    "connected" | "disconnected" | "closed"
  >("connected");
  const socketRef = useRef<NexPlaySocket | null>(null);
  const savedSessionRef = useRef(loadSavedSession(code));
  const hasConnectedRef = useRef(false);
  const submitJoinRef = useRef<(saved: SavedPlayerSession) => Promise<void>>(
    async () => {},
  );

  const submitJoin = async (
    saved?: SavedPlayerSession,
    event?: React.FormEvent<HTMLFormElement>,
  ) => {
    event?.preventDefault();
    if (isJoining) return;
    setIsJoining(true);
    setErrorMessage(null);
    const player = saved ?? { nickname: nickname.trim(), avatarId, a11y };
    const socket = createNexPlaySocket("pad");
    socketRef.current?.disconnect();
    socketRef.current = socket;
    socket.on("disconnect", () => setConnection("disconnected"));
    socket.on("connect", () => {
      setConnection("connected");
      if (!hasConnectedRef.current) {
        hasConnectedRef.current = true;
        return;
      }
      const savedSession = savedSessionRef.current;
      if (!savedSession) return;
      void joinRoom(socket, code, savedSession)
        .then((response) => {
          if (response.ok) return;
          setErrorMessage(response.error.message);
          setPlayerName(null);
          savedSessionRef.current = null;
          localStorage.removeItem(storageKey(code));
        })
        .catch((error: unknown) => {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Impossible de reprendre le salon.",
          );
        });
    });
    socket.on("room:closed", () => {
      setConnection("closed");
      setPlayerName(null);
      localStorage.removeItem(storageKey(code));
    });

    try {
      await connectSocket(socket);
      const response = await joinRoom(socket, code, player);
      if (!response.ok) {
        socket.disconnect();
        setErrorMessage(response.error.message);
        return;
      }
      const session = { ...player, token: response.data.token };
      localStorage.setItem(storageKey(code), JSON.stringify(session));
      savedSessionRef.current = session;
      setPlayerName(
        response.data.state.players.find((p) => p.id === response.data.playerId)
          ?.nickname ?? player.nickname,
      );
      setConnection("connected");
    } catch (error) {
      socket.disconnect();
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible de joindre le serveur.",
      );
    } finally {
      setIsJoining(false);
    }
  };

  submitJoinRef.current = async (saved) => submitJoin(saved);

  useEffect(() => {
    const saved = savedSessionRef.current;
    if (!saved) return;
    setNickname(saved.nickname);
    setAvatarId(saved.avatarId);
    setA11y(saved.a11y);
    void submitJoinRef.current(saved);
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      socketRef.current?.disconnect();
    },
    [],
  );

  const leaveRoom = async () => {
    const socket = socketRef.current;
    if (socket?.connected) {
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 3000);
        socket.emit("room:leave", {}, () => {
          window.clearTimeout(timeout);
          resolve();
        });
      });
    }
    socket?.disconnect();
    socketRef.current = null;
    localStorage.removeItem(storageKey(code));
    savedSessionRef.current = null;
    setPlayerName(null);
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <BrandLogo className="brand-logo" />
        <FullscreenButton />
      </header>
      <main className="home-page">
        <section aria-labelledby="join-title" className="hero">
          <p className="eyebrow">Salon {code}</p>
          {connection === "closed" && (
            <p className="closed-notice" role="alert">
              Ce salon a été fermé.
            </p>
          )}
          {playerName ? (
            <>
              <h1 id="join-title">Vous avez rejoint le salon.</h1>
              <p className="hero-description">Bienvenue, {playerName}.</p>
              {connection === "disconnected" && (
                <p className="connection-notice" role="status">
                  Connexion interrompue.
                </p>
              )}
              <button
                className="catalogue-button"
                onClick={() => void leaveRoom()}
                type="button"
              >
                Quitter le salon
              </button>
            </>
          ) : (
            <>
              <h1 id="join-title">Rejoignez la partie.</h1>
              <p className="hero-description">
                Choisissez un pseudo pour entrer dans le salon.
              </p>
              <form
                className="join-form"
                onSubmit={(event) => void submitJoin(undefined, event)}
              >
                <label htmlFor="player-nickname">Pseudo</label>
                <input
                  autoComplete="nickname"
                  id="player-nickname"
                  maxLength={16}
                  minLength={1}
                  onChange={(event) => setNickname(event.target.value)}
                  pattern="[a-zA-Z0-9 _-]+"
                  required
                  value={nickname}
                />
                <label htmlFor="player-avatar">Avatar</label>
                <select
                  id="player-avatar"
                  onChange={(event) =>
                    setAvatarId(event.target.value as AvatarId)
                  }
                  value={avatarId}
                >
                  {AVATAR_IDS.map((id) => (
                    <option key={id} value={id}>
                      {id.replace("avatar-", "Avatar ")}
                    </option>
                  ))}
                </select>
                <fieldset>
                  <legend>Accessibilité</legend>
                  <label>
                    <input
                      checked={a11y.largeText}
                      onChange={(event) =>
                        setA11y((current) => ({
                          ...current,
                          largeText: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />{" "}
                    Texte agrandi
                  </label>
                  <label>
                    <input
                      checked={a11y.reduceFlashing}
                      onChange={(event) =>
                        setA11y((current) => ({
                          ...current,
                          reduceFlashing: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />{" "}
                    Flashs réduits
                  </label>
                  <label>
                    <input
                      checked={a11y.noVibration}
                      onChange={(event) =>
                        setA11y((current) => ({
                          ...current,
                          noVibration: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />{" "}
                    Sans vibrations
                  </label>
                </fieldset>
                <button
                  className="create-room-button"
                  disabled={isJoining}
                  type="submit"
                >
                  {isJoining ? "Connexion…" : "Rejoindre le salon"}
                </button>
              </form>
              {errorMessage && (
                <p className="room-feedback room-feedback-error" role="alert">
                  {errorMessage}
                </p>
              )}
            </>
          )}
        </section>
      </main>
      <footer className="site-footer">
        <AccessibilityLink />
      </footer>
    </div>
  );
}
