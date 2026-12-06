import { paths } from "../../../shared/routing/paths";
import { AppShell, NarrowMain } from "../../../shared/ui/layout";
import { Notice } from "../../../shared/ui/Notice";
import { TextLink } from "../../../shared/ui/TextLink";

type RoomStatusProps = {
  message: string;
  /** Waiting for the server (polite status) rather than a final state. */
  pending?: boolean;
};

/** Full-screen message while there is no room to show. */
export function RoomStatus({ message, pending = false }: RoomStatusProps) {
  return (
    <AppShell>
      <NarrowMain className="items-center justify-center text-center">
        <Notice
          role={pending ? "status" : "alert"}
          tone={pending ? "info" : "error"}
        >
          {message}
        </Notice>
        {!pending && <TextLink to={paths.console}>Back to home</TextLink>}
      </NarrowMain>
    </AppShell>
  );
}
