import type { ReactNode } from "react";
import { cx } from "./cx";

type NoticeTone = "info" | "warning" | "error";

/** Info: neutral progress. Warning: degraded but working. Error: stopped. */
const TONES: Record<NoticeTone, string> = {
  info: "bg-card text-ink shadow-soft contrast-more:ring-2 contrast-more:ring-ink",
  warning: "bg-warning-bg text-warning-ink",
  error: "bg-danger-bg text-danger-ink",
};

type NoticeProps = {
  tone: NoticeTone;
  /** `status` for progress the user can wait on, `alert` for a problem. */
  role: "status" | "alert";
  className?: string;
  children: ReactNode;
};

/** A message about the connection or the room, in a soft colored pill. */
export function Notice({ tone, role, className, children }: NoticeProps) {
  return (
    <p
      className={cx(
        "rounded-3xl px-6 py-3.5 text-left font-extrabold",
        TONES[tone],
        className,
      )}
      role={role}
    >
      {children}
    </p>
  );
}
