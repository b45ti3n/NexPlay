import {
  type AvatarId,
  AvatarIdSchema,
  NicknameSchema,
  RoomCodeSchema,
  type RoomState,
} from "@nexplay/protocol";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { BrandHeader } from "../components/BrandHeader";
import { InlineMessage } from "../components/InlineMessage";
import { PlayerList } from "../components/PlayerList";
import { AVATARS } from "../lib/avatars";
import {
  clearPadToken,
  getPadAvatar,
  getPadNickname,
  getPadToken,
  savePadProfile,
} from "../lib/sessionStorage";
import { createNexPlaySocket, type NexPlaySocket } from "../socket";

type PhoneJoinPageProps = {
  initialCode: string;
};

type JoinCredentials = {
  code: string;
  nickname: string;
  avatarId: AvatarId;
  a11y: {
    largeText: boolean;
    reduceFlashing: boolean;
    noVibration: boolean;
  };
  token?: string;
};

const DEFAULT_A11Y = {
  largeText: false,
  reduceFlashing: false,
  noVibration: false,
};

export function PhoneJoinPage({ initialCode }: PhoneJoinPageProps) {
  const normalizedInitialCode = RoomCodeSchema.safeParse(initialCode);
  const codeFromUrl = normalizedInitialCode.success
    ? normalizedInitialCode.data
    : "";
  const [code, setCode] = useState(codeFromUrl);
  const [nickname, setNickname] = useState(
    () => getPadNickname(codeFromUrl) ?? "",
  );
  const storedAvatar = AvatarIdSchema.safeParse(getPadAvatar(codeFromUrl));
  const [avatarId, setAvatarId] = useState<AvatarId>(
    storedAvatar.success ? storedAvatar.data : "avatar-01",
  );
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [connection, setConnection] = useState("Not connected");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const socketRef = useRef<NexPlaySocket | null>(null);
  const credentialsRef = useRef<JoinCredentials | null>(null);

  useEffect(() => {
    const socket = createNexPlaySocket("pad");
    socketRef.current = socket;
    const onConnect = () => {
      const credentials = credentialsRef.current;
      if (!credentials) return;
      setConnection("Joining room…");
      socket.emit("room:join", credentials, (response) => {
        setBusy(false);
        if (!response.ok) {
          if (response.error.code === "UNKNOWN_TOKEN") {
            clearPadToken(credentials.code);
          }
          setConnection("Connected to server");
          setError(response.error.message);
          return;
        }
        credentialsRef.current = {
          ...credentials,
          token: response.data.token,
        };
        savePadProfile(credentials.code, {
          token: response.data.token,
          nickname: credentials.nickname,
          avatarId: credentials.avatarId,
        });
        setPlayerId(response.data.playerId);
        setRoomState(response.data.state);
        setConnection("Connected");
        setError("");
        setNotice("");
      });
    };
    const onState = (nextState: RoomState) => {
      setRoomState((current) =>
        !current || nextState.rev >= current.rev ? nextState : current,
      );
    };
    const onDisconnect = () => setConnection("Disconnected. Reconnecting…");
    const onClosed = () => {
      setRoomState(null);
      const activeCode = credentialsRef.current?.code;
      if (activeCode) clearPadToken(activeCode);
      setError("This room has closed. Join another room to continue.");
      setConnection("Room closed");
    };
    const onConnectError = (connectionError: Error) => {
      setBusy(false);
      setConnection("Could not connect");
      setError(connectionError.message || "The server could not be reached.");
    };

    socket.on("connect", onConnect);
    socket.on("room:state", onState);
    socket.on("room:closed", onClosed);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    const savedToken = getPadToken(codeFromUrl);
    const savedNickname = getPadNickname(codeFromUrl);
    if (codeFromUrl && savedToken && savedNickname) {
      const savedAvatar = AvatarIdSchema.safeParse(getPadAvatar(codeFromUrl));
      credentialsRef.current = {
        code: codeFromUrl,
        nickname: savedNickname,
        avatarId: savedAvatar.success ? savedAvatar.data : "avatar-01",
        a11y: DEFAULT_A11Y,
        token: savedToken,
      };
      setBusy(true);
      setConnection("Reconnecting…");
      socket.connect();
    }

    return () => {
      socket.disconnect();
      socket.off("connect", onConnect);
      socket.off("room:state", onState);
      socket.off("room:closed", onClosed);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socketRef.current = null;
    };
  }, [codeFromUrl]);

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const validCode = RoomCodeSchema.safeParse(code);
    if (!validCode.success) {
      setError("Enter a valid five-character room code.");
      return;
    }
    const validNickname = NicknameSchema.safeParse(nickname);
    if (!validNickname.success) {
      setError("Choose a nickname with 1–16 letters, numbers, spaces, _ or -.");
      return;
    }

    const savedToken = getPadToken(validCode.data);
    credentialsRef.current = {
      code: validCode.data,
      nickname: validNickname.data,
      avatarId,
      a11y: DEFAULT_A11Y,
      ...(savedToken ? { token: savedToken } : {}),
    };
    setBusy(true);
    setConnection("Connecting…");
    socketRef.current?.connect();
  }

  function leaveRoom() {
    const socket = socketRef.current;
    const credentials = credentialsRef.current;
    if (!socket || !credentials) return;
    socket.emit("room:leave", {}, (response) => {
      if (!response.ok) {
        setError(response.error.message);
        return;
      }
      clearPadToken(credentials.code);
      credentialsRef.current = null;
      setRoomState(null);
      setPlayerId(null);
      setNotice("You left the room.");
      setConnection("Connected to server");
    });
  }

  return (
    <main className="page-shell phone-shell">
      <BrandHeader status={connection} />
      {roomState ? (
        <section className="phone-card">
          <p className="eyebrow">Room {roomState.code}</p>
          <h1>You’re in!</h1>
          <p className="intro">
            {playerId === roomState.hostId
              ? "You’re the host. The room is ready for everyone."
              : "You’ve joined the room. Hang tight while everyone gets ready."}
          </p>
          <PlayerList state={roomState} />
          <button
            className="secondary-button full-width"
            onClick={leaveRoom}
            type="button"
          >
            Leave room
          </button>
        </section>
      ) : (
        <section className="phone-card">
          <p className="eyebrow">Play together</p>
          <h1>Join a room</h1>
          <p className="intro">
            Enter the code shown on the big screen and choose your player
            profile.
          </p>
          <form onSubmit={joinRoom} noValidate>
            <label htmlFor="room-code">Room code</label>
            <input
              id="room-code"
              name="room-code"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={5}
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              aria-describedby={error ? "join-error" : undefined}
              required
            />
            <label htmlFor="nickname">Nickname</label>
            <input
              id="nickname"
              name="nickname"
              autoComplete="nickname"
              maxLength={16}
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              aria-describedby={error ? "join-error" : undefined}
              required
            />
            <label htmlFor="avatar">Choose your avatar</label>
            <select
              id="avatar"
              name="avatar"
              value={avatarId}
              onChange={(event) =>
                setAvatarId(AvatarIdSchema.parse(event.target.value))
              }
            >
              {AVATARS.map((avatar) => (
                <option key={avatar.id} value={avatar.id}>
                  {avatar.emoji} {avatar.label}
                </option>
              ))}
            </select>
            {error && (
              <p id="join-error" className="error-message" role="alert">
                {error}
              </p>
            )}
            {notice && <InlineMessage>{notice}</InlineMessage>}
            {busy && <InlineMessage>{connection}</InlineMessage>}
            <button
              className="primary-button full-width"
              type="submit"
              disabled={busy}
            >
              {busy ? "Joining…" : "Join room"}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
