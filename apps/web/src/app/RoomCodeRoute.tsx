import { type RoomCode, RoomCodeSchema } from "@nexplay/protocol";
import type { ReactNode } from "react";
import { Navigate, useLocation, useParams } from "react-router";
import { NotFoundPage } from "./NotFoundPage";

type RoomCodeRouteProps = {
  render: (code: RoomCode) => ReactNode;
};

/**
 * Reads the `:code` URL parameter with the protocol's schema. A code typed in
 * lower case is redirected to its canonical form; an invalid one is a 404.
 */
export function RoomCodeRoute({ render }: RoomCodeRouteProps) {
  const { code: raw = "" } = useParams();
  const { pathname } = useLocation();
  const parsed = RoomCodeSchema.safeParse(raw);

  if (!parsed.success) return <NotFoundPage />;
  if (parsed.data !== raw) {
    return <Navigate replace to={pathname.replace(raw, parsed.data)} />;
  }
  return render(parsed.data);
}
