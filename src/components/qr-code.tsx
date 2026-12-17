"use client";

import { QRCodeSVG } from "qrcode.react";

/** QR code for the share URL, rendered as crisp SVG inside a white quiet zone. */
export function QrCode({
  value,
  size = 160,
  className,
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`inline-flex rounded-md border border-border bg-white p-2.5 ${className ?? ""}`}
      aria-label={`QR code for ${value}`}
      role="img"
    >
      <QRCodeSVG
        value={value}
        size={size}
        bgColor="#ffffff"
        fgColor="#141513"
        level="M"
      />
    </div>
  );
}
