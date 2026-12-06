import type { RoomCode } from "@nexplay/protocol";
import { QRCodeSVG } from "qrcode.react";
import { paths } from "../../../shared/routing/paths";
import { Card } from "../../../shared/ui/Card";
import { Label } from "../../../shared/ui/typography";
import { RoomCodeTiles } from "./RoomCodeTiles";

/**
 * QR colors must be plain values. Dark on light in every appearance, with
 * the light `qr-paper` padding as the quiet zone scanners need.
 */
const QR_INK = "#3b2f4a";
const QR_PAPER = "#fff7f3";

/** The room code to type, and the QR code that opens the pad page. */
export function RoomCodePanel({ code }: { code: RoomCode }) {
  const joinUrl = new URL(paths.pad(code), window.location.origin);

  return (
    <div className="flex gap-8 max-md:flex-col">
      <Card
        aria-labelledby="room-code-heading"
        className="flex flex-1 flex-col items-center justify-center gap-8 p-10 text-center max-sm:p-6"
      >
        <h2 id="room-code-heading">
          <Label className="text-[1.625rem]">Room code</Label>
        </h2>
        <RoomCodeTiles code={code} />
        <p className="text-[1.375rem] leading-snug font-extrabold text-balance text-ink-muted">
          Open{" "}
          <span className="rounded-xl bg-highlight px-2.5 py-0.5 text-ink">
            {joinUrl.host}
          </span>{" "}
          on your phone and enter the code.
        </p>
      </Card>

      <Card
        aria-label="QR code"
        className="flex w-72 flex-col items-center justify-center gap-6 p-10 max-md:w-full max-sm:p-6"
      >
        <a
          className="rounded-[1.75rem] bg-qr-paper p-4"
          href={joinUrl.toString()}
        >
          <QRCodeSVG
            bgColor={QR_PAPER}
            fgColor={QR_INK}
            level="M"
            size={178}
            title={`Join room ${code}`}
            value={joinUrl.toString()}
          />
        </a>
        <Label className="text-[1.375rem]">Scan to join</Label>
      </Card>
    </div>
  );
}
