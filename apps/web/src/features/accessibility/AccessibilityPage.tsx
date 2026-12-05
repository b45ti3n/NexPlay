import { useLocation, useNavigate } from "react-router";
import { paths } from "../../shared/routing/paths";
import { TextLink } from "../../shared/ui/TextLink";

/** `/accessibility`: reached from the footer of the console and the pad. */
export function AccessibilityPage() {
  const navigate = useNavigate();
  // "default" is the key of the first page of the visit: no page to go back to.
  const canGoBack = useLocation().key !== "default";

  return (
    <main className="mx-auto w-[min(100%-40px,760px)] py-[clamp(40px,10vh,100px)]">
      <TextLink
        onClick={(event) => {
          if (!canGoBack) return;
          event.preventDefault();
          navigate(-1);
        }}
        to={paths.console}
      >
        Back
      </TextLink>
      <h1 className="mt-8 mb-6 text-[clamp(2.25rem,6vw,4rem)] leading-[1.04] font-bold tracking-[-0.055em]">
        Accessibility statement
      </h1>
      <div className="space-y-4 text-lg leading-relaxed text-ink-muted">
        <p>
          NexPlay is committed to making its digital services accessible, in
          line with the WCAG 2.2 level AA criteria.
        </p>
        <p>
          A full conformance assessment of NexPlay is in progress. This
          statement will be updated as accessibility testing proceeds.
        </p>
      </div>
    </main>
  );
}
