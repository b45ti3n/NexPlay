import { createBrowserRouter, Navigate } from "react-router";
import { AccessibilityPage } from "../features/accessibility/AccessibilityPage";
import { ConsoleHomePage } from "../features/console/ConsoleHomePage";
import { ConsoleRoomPage } from "../features/console/ConsoleRoomPage";
import { PadPage } from "../features/pad/PadPage";
import { paths } from "../shared/routing/paths";
import { NotFoundPage } from "./NotFoundPage";
import { RoomCodeRoute } from "./RoomCodeRoute";

/** The routes of ADR-0004. `/dev` (simulator) is reserved for later. */
export const router = createBrowserRouter([
  { path: "/", element: <Navigate replace to={paths.console} /> },
  { path: paths.console, element: <ConsoleHomePage /> },
  {
    path: "/console/room/:code",
    element: (
      <RoomCodeRoute render={(code) => <ConsoleRoomPage code={code} />} />
    ),
  },
  {
    path: "/pad/:code",
    element: (
      // One pad session per room: a new code mounts a fresh page.
      <RoomCodeRoute render={(code) => <PadPage code={code} key={code} />} />
    ),
  },
  { path: paths.accessibility, element: <AccessibilityPage /> },
  { path: "*", element: <NotFoundPage /> },
]);
