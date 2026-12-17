"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Link2, QrCode as QrCodeIcon, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { QrCode } from "@/components/qr-code";
import { useCopy } from "@/hooks/use-copy";
import { useWebShare } from "@/hooks/use-web-share";
import { formatTransferId } from "@/lib/ids";

function formatRemaining(expiresAt: number, now: number): string {
  const diffMs = Math.max(0, expiresAt - now);
  if (diffMs === 0) return "Expired";
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m remaining`;
  }
  return `${minutes}m remaining`;
}

/**
 * Transfer Ticket Stub: share URL, 12-char Crockford code, inline desktop QR,
 * copy/share/modal QR actions, and live relative expiry countdown.
 */
export function ShareCard({
  shareUrl,
  roomId,
  expiresAt,
}: {
  shareUrl: string;
  roomId: string;
  expiresAt: number | null;
}) {
  const { copied, copy } = useCopy();
  const { support, share } = useWebShare();
  const [qrOpen, setQrOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setNow(Date.now());
    });
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [expiresAt]);

  const formattedCode = formatTransferId(roomId);

  const handleShare = async () => {
    await share({
      title: "File Burger",
      text: "Open this link to accept the file transfer:",
      url: shareUrl,
    });
  };

  return (
    <section
      aria-label="Share link"
      className="rounded-md border border-border bg-card"
    >
      {/* Ticket stub header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 text-xs sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-foreground">Transfer ticket</span>
          <span
            translate="no"
            className="rounded-sm border border-accent/30 bg-accent-soft px-2 py-0.5 font-mono font-semibold tracking-wider text-accent tabular-nums"
          >
            {formattedCode}
          </span>
        </div>
        {expiresAt && now !== null && (
          <span className="font-mono tabular-nums text-muted-foreground">
            {formatRemaining(expiresAt, now)}
          </span>
        )}
      </div>

      {/* Main stub body with inline QR on desktop */}
      <div className="grid gap-5 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-semibold tracking-tight sm:text-xl">
            Your files are ready
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Send this link or code to your recipient. Transfer begins as soon as
            they accept.
          </p>

          <div className="mt-4 flex items-center gap-2 rounded-md border border-border bg-muted/60 px-3 py-2">
            <Link2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <code
              translate="no"
              className="min-w-0 flex-1 truncate font-mono text-sm text-foreground"
              aria-label={`Share link: ${shareUrl}`}
            >
              {shareUrl}
            </code>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="md" onClick={() => void copy(shareUrl)}>
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button
              size="md"
              variant="outline"
              onClick={() => setQrOpen(true)}
              className="sm:hidden"
            >
              <QrCodeIcon className="h-4 w-4" aria-hidden="true" />
              QR Code
            </Button>
            <Button
              size="md"
              variant="ghost"
              onClick={() => setQrOpen(true)}
              className="hidden sm:inline-flex"
            >
              <QrCodeIcon className="h-4 w-4" aria-hidden="true" />
              Enlarge QR
            </Button>
            {support === "supported" && (
              <Button
                size="md"
                variant="outline"
                onClick={() => void handleShare()}
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share
              </Button>
            )}
          </div>
        </div>

        {/* Inline scannable QR on >= sm */}
        <div className="hidden flex-col items-center gap-1.5 sm:flex">
          <QrCode value={shareUrl} size={116} />
          <span className="text-xs text-muted-foreground">
            Scan to receive
          </span>
        </div>
      </div>

      <Dialog open={qrOpen} onClose={() => setQrOpen(false)} title="Scan to accept">
        <div className="flex flex-col items-center gap-4">
          <QrCode value={shareUrl} size={200} />
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Scan with the recipient’s camera to open this transfer directly.
          </p>
          <code
            translate="no"
            className="rounded-md border border-border bg-muted px-3 py-1.5 font-mono text-sm tracking-wider"
          >
            {formattedCode}
          </code>
        </div>
      </Dialog>
    </section>
  );
}
