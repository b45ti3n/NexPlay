import type { ReactNode } from "react";
import { cx } from "./cx";

type NoticeTone = "warning" | "error";

const TONES: Record<NoticeTone, string> = {
  warning: "border-warning text-warning-ink",
  error: "border-danger text-danger-ink",
};

type NoticeProps = {
  tone: NoticeTone;
  /** `status` for progress the user can wait on, `alert` for a problem. */
  role: "status" | "alert";
  className?: string;
  children: ReactNode;
};

/** A message about the connection or the room, set apart by a side bar. */
export function Notice({ tone, role, className, children }: NoticeProps) {
  return (
    <p
      className={cx(
        "border-l-3 bg-surface-raised px-4 py-3 text-left",
        TONES[tone],
        className,
      )}
      role={role}
    >
      {children}
    </p>
  );
}
