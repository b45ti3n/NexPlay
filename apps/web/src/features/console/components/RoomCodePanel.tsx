import type { RoomCode } from "@nexplay/protocol";
import { QRCodeSVG } from "qrcode.react";
import { paths } from "../../../shared/routing/paths";
import { Kicker } from "../../../shared/ui/typography";

/** The room code and the QR code that opens the pad page. */
export function RoomCodePanel({ code }: { code: RoomCode }) {
  const joinUrl = new URL(paths.pad(code), window.location.origin).toString();

  return (
    <section
      aria-labelledby="room-code-heading"
      className="grid min-h-75 grid-cols-[minmax(0,1fr)_196px] items-center gap-5 rounded-lg border border-line-strong bg-surface p-7 max-sm:grid-cols-1 max-sm:justify-items-center max-sm:px-4.5 max-sm:text-center"
    >
      <div className="min-w-0">
        <Kicker>Ready to play?</Kicker>
        <h2
          className="text-2xl font-bold tracking-tight max-sm:text-xl"
          id="room-code-heading"
        >
          Join the room
        </h2>
        <p className="mt-3 mb-5.5 max-w-92 leading-normal text-ink-muted">
          Scan the QR code or enter this code on your phone.
        </p>
        <p className="font-mono text-code leading-none font-bold tracking-[0.11em] text-highlight">
          {code}
        </p>
        <p className="mt-2 text-sm text-ink-subtle">Room code</p>
      </div>

      <div className="flex flex-col items-center gap-2.5">
        <QRCodeSVG
          bgColor="#ffffff"
          className="block size-43 rounded bg-white p-1.5"
          fgColor="#101820"
          includeMargin
          level="M"
          size={172}
          title={`QR code to join room ${code}`}
          value={joinUrl}
        />
        <a
          className="text-center text-xs text-link underline-offset-3"
          href={joinUrl}
        >
          Open on a phone
        </a>
      </div>
    </section>
  );
}
