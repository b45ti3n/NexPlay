import type { RoomCode } from "@nexplay/protocol";
import { QRCodeSVG } from "qrcode.react";

type RoomCodePanelProps = {
  code: RoomCode;
};

export function RoomCodePanel({ code }: RoomCodePanelProps) {
  const joinUrl = new URL(`/c/${code}`, window.location.origin).toString();

  return (
    <section aria-labelledby="room-code-heading" className="room-code-panel">
      <div className="room-code-content">
        <p className="panel-kicker">Ready to play?</p>
        <h2 id="room-code-heading">Join the room</h2>
        <p className="room-instructions">
          Scan the QR code or enter this code on your phone.
        </p>
        <p className="room-code">{code}</p>
        <p className="room-code-hint">Room code</p>
      </div>

      <div className="qr-code-wrap">
        <QRCodeSVG
          bgColor="#ffffff"
          fgColor="#101820"
          includeMargin
          level="M"
          size={172}
          title={`QR code to join room ${code}`}
          value={joinUrl}
        />
        <a className="join-url" href={joinUrl}>
          Open on a phone
        </a>
      </div>
    </section>
  );
}
