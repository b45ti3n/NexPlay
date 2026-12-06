import { paths } from "../shared/routing/paths";
import { AppShell, NarrowMain } from "../shared/ui/layout";
import { TextLink } from "../shared/ui/TextLink";
import { Lead, PageTitle } from "../shared/ui/typography";

/** Any unknown URL, including a malformed room code. */
export function NotFoundPage() {
  return (
    <AppShell>
      <NarrowMain
        className="items-center justify-center text-center"
        labelledBy="not-found-title"
      >
        <PageTitle id="not-found-title">Page not found.</PageTitle>
        <Lead>This address does not lead anywhere in nexplay.</Lead>
        <TextLink to={paths.console}>Back to home</TextLink>
      </NarrowMain>
    </AppShell>
  );
}
