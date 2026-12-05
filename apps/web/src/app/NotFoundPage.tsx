import { paths } from "../shared/routing/paths";
import { AppShell, CenteredMain } from "../shared/ui/layout";
import { TextLink } from "../shared/ui/TextLink";
import { DisplayTitle, Lead } from "../shared/ui/typography";

/** Any unknown URL, including a malformed room code. */
export function NotFoundPage() {
  return (
    <AppShell>
      <CenteredMain labelledBy="not-found-title">
        <DisplayTitle id="not-found-title">Page not found.</DisplayTitle>
        <Lead>This address does not lead anywhere in NexPlay.</Lead>
        <TextLink to={paths.console}>Back to home</TextLink>
      </CenteredMain>
    </AppShell>
  );
}
