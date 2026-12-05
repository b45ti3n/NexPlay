import { paths } from "../../../shared/routing/paths";
import { AppShell, CenteredMain } from "../../../shared/ui/layout";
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
      <CenteredMain>
        <Notice
          role={pending ? "status" : "alert"}
          tone={pending ? "warning" : "error"}
        >
          {message}
        </Notice>
        {!pending && (
          <TextLink className="mt-5 inline-block" to={paths.console}>
            Back to home
          </TextLink>
        )}
      </CenteredMain>
    </AppShell>
  );
}
