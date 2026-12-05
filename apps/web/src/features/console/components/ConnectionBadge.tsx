import { cx } from "../../../shared/ui/cx";

export type LobbyStatus = "online" | "reconnecting" | "ended";

const LABELS: Record<LobbyStatus, string> = {
  online: "Live",
  reconnecting: "Connection lost",
  ended: "Room closed",
};

/** The console's link to the server, shown in the header. */
export function ConnectionBadge({ status }: { status: LobbyStatus }) {
  return (
    <span className="inline-flex min-h-9.5 items-center gap-2.5 whitespace-nowrap rounded-full border border-line-strong px-3 py-1.5 text-sm text-ink-soft max-sm:min-h-8 max-sm:px-2 max-sm:text-xs">
      <span
        aria-hidden="true"
        className={cx(
          "size-2 rounded-full",
          status === "online" ? "bg-success" : "bg-danger",
        )}
      />
      {LABELS[status]}
    </span>
  );
}
