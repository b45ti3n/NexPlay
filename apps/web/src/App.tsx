import { type RoomCode, RoomCodeSchema } from "@nexplay/protocol";
import { useCallback, useEffect, useState } from "react";
import { AccessibilityStatementPage } from "./pages/AccessibilityStatementPage";
import { ConsoleRoomPage } from "./pages/ConsoleRoomPage";
import { HomePage } from "./pages/HomePage";
import { JoinRoomPage } from "./pages/JoinRoomPage";
import { useConsoleSession } from "./realtime";
import "./styles.css";

type Route =
  | { name: "home" }
  | { name: "accessibility" }
  | { name: "join"; code: RoomCode }
  | { name: "room"; code: RoomCode };

function parseRoute(pathname: string): Route {
  if (pathname === "/accessibility") return { name: "accessibility" };
  const join = pathname.match(/^\/c\/([^/]+)\/?$/);
  const joinCode = join && RoomCodeSchema.safeParse(join[1]);
  if (joinCode?.success) return { name: "join", code: joinCode.data };
  const room = pathname.match(/^\/room\/([^/]+)\/?$/);
  const roomCode = room && RoomCodeSchema.safeParse(room[1]);
  if (roomCode?.success) return { name: "room", code: roomCode.data };
  return { name: "home" };
}

type Navigate = (path: string, options?: { replace?: boolean }) => void;

function usePathname(): [string, Navigate] {
  const [pathname, setPathname] = useState(window.location.pathname);
  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const navigate = useCallback<Navigate>((path, options) => {
    if (options?.replace) window.history.replaceState(null, "", path);
    else window.history.pushState(null, "", path);
    setPathname(path);
  }, []);
  return [pathname, navigate];
}

export default function App() {
  const [pathname, navigate] = usePathname();
  const route = parseRoute(pathname);

  if (route.name === "accessibility") return <AccessibilityStatementPage />;
  if (route.name === "join") return <JoinRoomPage code={route.code} />;
  return <ConsoleApp navigate={navigate} route={route} />;
}

function ConsoleApp({
  route,
  navigate,
}: {
  route: Extract<Route, { name: "home" | "room" }>;
  navigate: Navigate;
}) {
  const { session, state } = useConsoleSession();
  const roomCode = route.name === "room" ? route.code : null;

  // Open the room of the URL (after a reload: room:resume), or let it go
  // when leaving the room pages. A room this screen cannot open sends back
  // home, where the error is shown.
  useEffect(() => {
    if (!roomCode) {
      session.disconnect();
      return;
    }
    void session.resumeRoom(roomCode).then(() => {
      if (session.store.get().kind === "idle") navigate("/", { replace: true });
    });
  }, [roomCode, session, navigate]);

  if (route.name === "home") {
    return (
      <HomePage
        error={state.kind === "idle" ? state.error : null}
        isCreatingRoom={state.kind === "pending"}
        onCreateRoom={async () => {
          const created = await session.createRoom();
          if (created.ok) navigate(`/room/${created.data}`);
        }}
      />
    );
  }

  return (
    <ConsoleRoomPage
      onCloseRoom={async () => {
        const closed = await session.closeRoom();
        if (closed.ok) navigate("/");
      }}
      state={state}
    />
  );
}
