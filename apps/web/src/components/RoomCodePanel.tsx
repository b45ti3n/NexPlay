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
        <p className="panel-kicker">Prêt à jouer ?</p>
        <h2 id="room-code-heading">Rejoignez le salon</h2>
        <p className="room-instructions">
          Scannez le QR code ou saisissez ce code sur votre téléphone.
        </p>
        <p className="room-code">{code}</p>
        <p className="room-code-hint">Code du salon</p>
      </div>

      <div className="qr-code-wrap">
        <QRCodeSVG
          bgColor="#ffffff"
          fgColor="#101820"
          includeMargin
          level="M"
          size={172}
          title={`QR code pour rejoindre le salon ${code}`}
          value={joinUrl}
        />
        <a className="join-url" href={joinUrl}>
          Ouvrir sur un téléphone
        </a>
      </div>
    </section>
  );
}
