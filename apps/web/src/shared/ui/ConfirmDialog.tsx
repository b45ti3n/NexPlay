import { type ReactNode, useEffect, useId, useRef } from "react";
import { Button } from "./Button";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  /** The destructive action, named by what it does ("Close room"). */
  confirmLabel: string;
  onConfirm: () => void;
  /** Also called on Escape and on a click outside the dialog. */
  onCancel: () => void;
};

/**
 * Asks before an action that cannot be undone. A native modal `<dialog>`:
 * the page behind is inert, focus stays inside, Escape cancels. Focus starts
 * on Cancel, so a stray Enter never destroys anything.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape is the keyboard twin of the backdrop click (onCancel).
    <dialog
      aria-describedby={bodyId}
      aria-labelledby={titleId}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-card bg-card p-0 text-ink shadow-card backdrop:bg-scrim contrast-more:ring-2 contrast-more:ring-ink"
      onCancel={(event) => {
        // Escape: let React state close it, so `open` stays the truth.
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        // The content fills the dialog, so only a backdrop click lands on it.
        if (event.target === event.currentTarget) onCancel();
      }}
      ref={ref}
    >
      <div className="p-8">
        <h2 className="font-display text-3xl font-bold" id={titleId}>
          {title}
        </h2>
        <div className="mt-2 text-lg text-ink-muted" id={bodyId}>
          {children}
        </div>
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <Button autoFocus onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onConfirm} variant="danger">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
