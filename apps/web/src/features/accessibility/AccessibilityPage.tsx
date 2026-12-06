import { useLocation, useNavigate } from "react-router";
import { paths } from "../../shared/routing/paths";
import { Card } from "../../shared/ui/Card";
import { AppShell } from "../../shared/ui/layout";
import { TextLink } from "../../shared/ui/TextLink";
import { PageTitle } from "../../shared/ui/typography";

/** `/accessibility`: reached from the footer of the console and the pad. */
export function AccessibilityPage() {
  const navigate = useNavigate();
  // "default" is the key of the first page of the visit: no page to go back to.
  const canGoBack = useLocation().key !== "default";

  return (
    <AppShell>
      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 py-10">
        <TextLink
          className="self-start"
          onClick={(event) => {
            if (!canGoBack) return;
            event.preventDefault();
            navigate(-1);
          }}
          to={paths.console}
        >
          ← Back
        </TextLink>
        <Card
          aria-labelledby="accessibility-title"
          className="flex flex-col gap-5 px-10 py-9 max-sm:px-6"
        >
          <PageTitle id="accessibility-title">
            Accessibility statement
          </PageTitle>
          <p className="text-lg leading-relaxed text-ink-muted">
            NexPlay is committed to making its digital services accessible, in
            line with the WCAG 2.2 level AA criteria.
          </p>
          <p className="text-lg leading-relaxed text-ink-muted">
            A full conformance assessment of NexPlay is in progress. This
            statement will be updated as accessibility testing proceeds.
          </p>
        </Card>
      </main>
    </AppShell>
  );
}
