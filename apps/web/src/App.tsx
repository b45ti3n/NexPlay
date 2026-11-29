import { RoomCodeSchema } from "@nexplay/protocol";
import { ConsoleRoomPage } from "./pages/ConsoleRoomPage";
import { HomePage } from "./pages/HomePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PhoneJoinPage } from "./pages/PhoneJoinPage";

export default function App() {
  const path = window.location.pathname;
  const roomMatch = path.match(/^\/room\/([^/]+)\/?$/);
  const padMatch = path.match(/^\/c(?:\/([^/]+))?\/?$/);

  if (roomMatch) {
    const parsedCode = RoomCodeSchema.safeParse(roomMatch[1]);
    return parsedCode.success ? (
      <ConsoleRoomPage code={parsedCode.data} />
    ) : (
      <NotFoundPage />
    );
  }
  if (padMatch) {
    return <PhoneJoinPage initialCode={padMatch[1] ?? ""} />;
  }
  return path === "/" ? <HomePage /> : <NotFoundPage />;
}
