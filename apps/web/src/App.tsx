import {
  type Ack,
  RoomCodeSchema,
  type RoomCreateAckData,
  type RoomState,
} from "@nexplay/protocol";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadGameCatalog } from "./lib/gameCatalog";
import {
  createMockLobbySession,
  describeRoomStateChange,
  type LobbySession,
} from "./lib/lobby";
import { AccessibilityStatementPage } from "./pages/AccessibilityStatementPage";
import { GameCatalogPage } from "./pages/GameCatalogPage";
import { HomePage } from "./pages/HomePage";
import { LobbyPage } from "./pages/LobbyPage";
import type { NexPlaySocket } from "./socket";
import { connectSocket, createNexPlaySocket } from "./socket";
import "./styles.css";

const gameCatalog = loadGameCatalog();

function getInitialLobby(pathname: string): LobbySession | null {
  const match = pathname.match(/^\/room\/([^/]+)(?:\/catalogue)?\/?$/);
  if (!match) return null;

  const parsedCode = RoomCodeSchema.safeParse(match[1]);
  return parsedCode.success ? createMockLobbySession(parsedCode.data) : null;
}

function createRoomRequest(
  socket: NexPlaySocket,
): Promise<Ack<RoomCreateAckData>> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("Le serveur ne répond pas.")),
      5000,
    );
    socket.emit("room:create", {}, (response) => {
      window.clearTimeout(timeout);
      resolve(response);
    });
  });
}

export default function App() {
  const [pathname, setPathname] = useState(window.location.pathname);
  const [lobby, setLobby] = useState<LobbySession | null>(() =>
    getInitialLobby(window.location.pathname),
  );
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const activeSocketRef = useRef<NexPlaySocket | null>(null);
  const lobbyRef = useRef(lobby);
  const roomStateRef = useRef<RoomState | null>(lobby?.room ?? null);

  const updateLobby = useCallback((nextLobby: LobbySession | null) => {
    lobbyRef.current = nextLobby;
    roomStateRef.current = nextLobby?.room ?? null;
    setLobby(nextLobby);
  }, []);

  const navigateToLobby = (nextLobby: LobbySession) => {
    updateLobby(nextLobby);
    const nextPath = `/room/${nextLobby.room.code}`;
    window.history.pushState(null, "", nextPath);
    setPathname(nextPath);
  };

  const showMockLobby = () => {
    navigateToLobby(createMockLobbySession());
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

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname;
      setPathname(nextPath);
      const nextLobby = getInitialLobby(nextPath);

      if (nextLobby) {
        const currentLobby = lobbyRef.current;
        if (currentLobby?.room.code === nextLobby.room.code) return;
        updateLobby(nextLobby);
        return;
      }

      activeSocketRef.current?.disconnect();
      activeSocketRef.current = null;
      updateLobby(null);
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [updateLobby]);

  useEffect(
    () => () => {
      activeSocketRef.current?.disconnect();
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
      } catch {
        socket.disconnect();
        showMockLobby();
        return;
      }

      socket.on("room:state", (roomState) => {
        const previousRoomState = roomStateRef.current;
        const activity = previousRoomState
          ? describeRoomStateChange(previousRoomState, roomState)
          : null;
        roomStateRef.current = roomState;

        const currentLobby = lobbyRef.current;
        if (currentLobby?.mode !== "server") return;
        updateLobby({
          ...currentLobby,
          room: roomState,
          activity,
          connection: "connected",
        });
      });

      socket.on("room:closed", () => {
        const currentLobby = lobbyRef.current;
        if (currentLobby?.mode !== "server") return;
        updateLobby({
          ...currentLobby,
          connection: "closed",
          closeReason:
            "Le salon a été fermé automatiquement après une période d’inactivité.",
        });
      });

      socket.on("disconnect", () => {
        const currentLobby = lobbyRef.current;
        if (
          currentLobby?.mode !== "server" ||
          currentLobby.connection === "closed"
        ) {
          return;
        }
        updateLobby({ ...currentLobby, connection: "disconnected" });
      });

      socket.on("connect", () => {
        const currentLobby = lobbyRef.current;
        if (
          currentLobby?.mode !== "server" ||
          currentLobby.connection === "closed"
        ) {
          return;
        }
        updateLobby({ ...currentLobby, connection: "connected" });
      });

      let response: Ack<RoomCreateAckData>;
      try {
        response = await createRoomRequest(socket);
      } catch {
        socket.disconnect();
        showMockLobby();
        return;
      }

      if (!response.ok) {
        socket.disconnect();
        setErrorMessage(response.error.message);
        return;
      }

      activeSocketRef.current = socket;
      navigateToLobby({
        mode: "server",
        connection: "connected",
        room: response.data.state,
        activity: null,
        closeReason: null,
      });
    } finally {
      setIsCreatingRoom(false);
    }
  };

  if (window.location.pathname === "/accessibilite") {
    return <AccessibilityStatementPage />;
  }

  if (/^\/room\/[^/]+\/catalogue\/?$/.test(pathname) && lobby) {
    return (
      <GameCatalogPage catalog={gameCatalog} onBackToLobby={backToLobby} />
    );
  }

  if (pathname.startsWith("/room/") && lobby) {
    return <LobbyPage onOpenCatalog={openCatalog} session={lobby} />;
  }

  return (
    <HomePage
      errorMessage={errorMessage}
      isCreatingRoom={isCreatingRoom}
      onCreateRoom={createRoom}
    />
  );
}
