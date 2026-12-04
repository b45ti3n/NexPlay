import {
  type Ack,
  RoomCodeSchema,
  type RoomCreateAckData,
  type RoomResumeAckData,
  type RoomState,
} from "@nexplay/protocol";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadGameCatalog } from "./lib/gameCatalog";
import { describeRoomStateChange, type LobbySession } from "./lib/lobby";
import { AccessibilityStatementPage } from "./pages/AccessibilityStatementPage";
import { GameCatalogPage } from "./pages/GameCatalogPage";
import { HomePage } from "./pages/HomePage";
import { JoinRoomPage } from "./pages/JoinRoomPage";
import { LobbyPage } from "./pages/LobbyPage";
import type { NexPlaySocket } from "./socket";
import { connectSocket, createNexPlaySocket } from "./socket";
import "./styles.css";

const gameCatalog = loadGameCatalog();

function emitAck<T>(
  emit: (ack: (response: Ack<T>) => void) => void,
): Promise<Ack<T>> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("Le serveur ne répond pas.")),
      5000,
    );
    emit((response) => {
      window.clearTimeout(timeout);
      resolve(response);
    });
  });
}

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [lobby, setLobby] = useState<LobbySession | null>(null);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const activeSocketRef = useRef<NexPlaySocket | null>(null);
  const pollingTimerRef = useRef<number | null>(null);
  const lobbyRef = useRef(lobby);
  const roomStateRef = useRef<RoomState | null>(null);

  const updateLobby = useCallback((nextLobby: LobbySession | null) => {
    lobbyRef.current = nextLobby;
    roomStateRef.current = nextLobby?.room ?? null;
    setLobby(nextLobby);
  }, []);

  const subscribeToRoom = useCallback(
    (socket: NexPlaySocket) => {
      socket.on("room:state", (roomState) => {
        const previousRoomState = roomStateRef.current;
        const activity = previousRoomState
          ? describeRoomStateChange(previousRoomState, roomState)
          : null;
        roomStateRef.current = roomState;
        const currentLobby = lobbyRef.current;
        if (!currentLobby) return;
        updateLobby({
          ...currentLobby,
          room: roomState,
          activity,
          connection: "connected",
        });
      });
      socket.on("room:closed", ({ reason }) => {
        const currentLobby = lobbyRef.current;
        if (!currentLobby) return;
        updateLobby({
          ...currentLobby,
          connection: "closed",
          closeReason: reason ?? "Le salon a été fermé par le serveur.",
        });
        sessionStorage.removeItem(`nexplay:console:${currentLobby.room.code}`);
      });
      socket.on("disconnect", () => {
        const currentLobby = lobbyRef.current;
        if (!currentLobby || currentLobby.connection === "closed") return;
        updateLobby({ ...currentLobby, connection: "disconnected" });
      });
      socket.on("connect", () => {
        const currentLobby = lobbyRef.current;
        if (!currentLobby || currentLobby.connection === "closed") return;
        updateLobby({ ...currentLobby, connection: "connected" });
      });
    },
    [updateLobby],
  );

  const startRoomPolling = useCallback(
    (
      socket: NexPlaySocket,
      code: RoomCreateAckData["code"],
      consoleToken: RoomCreateAckData["consoleToken"],
    ) => {
      if (pollingTimerRef.current !== null) {
        window.clearInterval(pollingTimerRef.current);
      }
      pollingTimerRef.current = window.setInterval(() => {
        if (!socket.connected) return;
        void emitAck<RoomResumeAckData>((ack) =>
          socket.emit("room:resume", { code, consoleToken }, ack),
        )
          .then((response) => {
            if (!response.ok) return;
            const previousRoomState = roomStateRef.current;
            const activity = previousRoomState
              ? describeRoomStateChange(previousRoomState, response.data.state)
              : null;
            roomStateRef.current = response.data.state;
            const currentLobby = lobbyRef.current;
            if (currentLobby) {
              updateLobby({
                ...currentLobby,
                room: response.data.state,
                activity,
              });
            }
          })
          .catch(() => undefined);
      }, 2000);
    },
    [updateLobby],
  );

  const navigateToLobby = (nextLobby: LobbySession) => {
    updateLobby(nextLobby);
    const nextPath = `/room/${nextLobby.room.code}`;
    window.history.pushState(null, "", nextPath);
    setPathname(nextPath);
  };

  const openCatalog = () => {
    if (!lobby) return;
    const nextPath = `/room/${lobby.room.code}/catalogue`;
    window.history.pushState(null, "", nextPath);
    setPathname(nextPath);
  };

  const backToLobby = () => {
    if (!lobby) return;
    const nextPath = `/room/${lobby.room.code}`;
    window.history.pushState(null, "", nextPath);
    setPathname(nextPath);
  };

  const closeRoom = async () => {
    const currentLobby = lobbyRef.current;
    const socket = activeSocketRef.current;
    if (!currentLobby || !socket) return;
    try {
      const response = await emitAck<Record<string, never>>((ack) =>
        socket.emit("room:close", {}, ack),
      );
      if (!response.ok) {
        setRouteError(response.error.message);
        return;
      }
      sessionStorage.removeItem(`nexplay:console:${currentLobby.room.code}`);
      if (pollingTimerRef.current !== null)
        window.clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
      activeSocketRef.current = null;
      socket.disconnect();
      updateLobby(null);
      window.history.pushState(null, "", "/");
      setPathname("/");
    } catch (error) {
      setRouteError(
        error instanceof Error
          ? error.message
          : "Impossible de fermer le salon.",
      );
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname;
      setPathname(nextPath);
      const currentLobby = lobbyRef.current;
      if (
        currentLobby &&
        nextPath.startsWith(`/room/${currentLobby.room.code}`)
      )
        return;
      activeSocketRef.current?.disconnect();
      activeSocketRef.current = null;
      if (pollingTimerRef.current !== null)
        window.clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
      updateLobby(null);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [updateLobby]);

  useEffect(() => {
    const match = window.location.pathname.match(
      /^\/room\/([^/]+)(?:\/catalogue)?\/?$/,
    );
    if (!match) return;
    const parsedCode = RoomCodeSchema.safeParse(match[1]);
    if (!parsedCode.success) return;
    const { data: code } = parsedCode;
    const consoleToken = sessionStorage.getItem(`nexplay:console:${code}`);
    if (!consoleToken) return;

    const socket = createNexPlaySocket("console");
    activeSocketRef.current = socket;
    subscribeToRoom(socket);
    void (async () => {
      try {
        await connectSocket(socket);
        const response = await emitAck<RoomResumeAckData>((ack) =>
          socket.emit(
            "room:resume",
            {
              code,
              consoleToken: consoleToken as RoomCreateAckData["consoleToken"],
            },
            ack,
          ),
        );
        if (!response.ok) {
          sessionStorage.removeItem(`nexplay:console:${code}`);
          socket.disconnect();
          activeSocketRef.current = null;
          setRouteError(response.error.message);
          return;
        }
        roomStateRef.current = response.data.state;
        updateLobby({
          connection: "connected",
          room: response.data.state,
          activity: null,
          closeReason: null,
        });
        startRoomPolling(
          socket,
          code,
          consoleToken as RoomCreateAckData["consoleToken"],
        );
      } catch (error) {
        socket.disconnect();
        activeSocketRef.current = null;
        setRouteError(
          error instanceof Error
            ? error.message
            : "Impossible de reprendre le salon.",
        );
      }
    })();
    return () => {
      if (pollingTimerRef.current !== null)
        window.clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
      socket.disconnect();
    };
    // Resume only from the room URL and token present at first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRoomPolling, subscribeToRoom, updateLobby]);

  useEffect(
    () => () => {
      activeSocketRef.current?.disconnect();
      if (pollingTimerRef.current !== null)
        window.clearInterval(pollingTimerRef.current);
    },
    [],
  );

  const createRoom = async () => {
    if (isCreatingRoom) return;
    setIsCreatingRoom(true);
    setErrorMessage(null);
    const socket = createNexPlaySocket("console");
    try {
      try {
        await connectSocket(socket);
      } catch (error) {
        socket.disconnect();
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Impossible de joindre le serveur.",
        );
        return;
      }
      subscribeToRoom(socket);
      const response = await emitAck<RoomCreateAckData>((ack) =>
        socket.emit("room:create", {}, ack),
      );
      if (!response.ok) {
        socket.disconnect();
        setErrorMessage(response.error.message);
        return;
      }
      activeSocketRef.current = socket;
      sessionStorage.setItem(
        `nexplay:console:${response.data.code}`,
        response.data.consoleToken,
      );
      startRoomPolling(socket, response.data.code, response.data.consoleToken);
      navigateToLobby({
        connection: "connected",
        room: response.data.state,
        activity: null,
        closeReason: null,
      });
    } catch (error) {
      socket.disconnect();
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible de créer le salon.",
      );
    } finally {
      setIsCreatingRoom(false);
    }
  };

  if (pathname === "/accessibilite") return <AccessibilityStatementPage />;

  const joinMatch = pathname.match(/^\/c\/([^/]+)\/?$/);
  const joinCode = joinMatch ? RoomCodeSchema.safeParse(joinMatch[1]) : null;
  if (joinMatch && joinCode?.success)
    return <JoinRoomPage code={joinCode.data} />;

  if (/^\/room\/[^/]+\/catalogue\/?$/.test(pathname) && lobby) {
    return (
      <GameCatalogPage catalog={gameCatalog} onBackToLobby={backToLobby} />
    );
  }
  if (pathname.startsWith("/room/") && lobby) {
    return (
      <LobbyPage
        onCloseRoom={closeRoom}
        onOpenCatalog={openCatalog}
        routeError={routeError}
        session={lobby}
      />
    );
  }

  return (
    <HomePage
      errorMessage={errorMessage ?? routeError}
      isCreatingRoom={isCreatingRoom}
      onCreateRoom={createRoom}
    />
  );
}
