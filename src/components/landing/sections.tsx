"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { Dropzone } from "@/components/dropzone";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { isValidTransferId, normalizeTransferId } from "@/lib/ids";
import type { FaqItem } from "@/lib/faq";

export function Hero({
  onFiles,
}: {
  onFiles: (files: File[]) => void;
}) {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  const handleJoin = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setCodeError("Enter a 12-character transfer code or paste a link.");
      return;
    }

    // Accept pasted /receive/<id> URLs in addition to raw transfer codes.
    const urlMatch = trimmed.match(/\/receive\/([a-zA-Z0-9-_.]+)/i);
    const candidate = urlMatch ? urlMatch[1]! : trimmed;
    const normalized = normalizeTransferId(candidate);

    if (!isValidTransferId(normalized)) {
      setCodeError("Codes are 12 characters, such as 8K4X-2P9Q-WM5T.");
      return;
    }

    setCodeError(null);
    router.push(`/receive/${normalized}`);
  };

  return (
    <section className="border-b border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-12 lg:py-16">
        {/* Left column: concise statement + receive-by-code entry */}
        <div className="flex flex-col justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold leading-[1.08] tracking-[-0.02em] sm:text-5xl">
              Send files directly between browsers.
            </h1>
            <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-muted-foreground">
              Drop any file to open a peer-to-peer WebRTC link. Bytes flow
              straight from your tab to the recipient’s browser—encrypted with
              DTLS, never uploaded to a server.
            </p>

            <ul className="mt-6 space-y-2 text-sm text-foreground">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>No file size cap, no account, no cloud queue</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>Chunked streaming with live SHA-256 verification</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <span>Optional password verifier derived locally in browser</span>
              </li>
            </ul>
          </div>

          <form
            onSubmit={handleJoin}
            className="mt-8 rounded-md border border-border bg-card p-4"
            noValidate
          >
            <label
              htmlFor="receive-code-input"
              className="block font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground"
            >
              Receive by code or link
            </label>
            <div className="mt-2 flex gap-2">
              <Input
                id="receive-code-input"
                name="transferCode"
                type="text"
                value={codeInput}
                onChange={(event) => {
                  setCodeInput(event.target.value);
                  if (codeError) setCodeError(null);
                }}
                placeholder="8K4X-2P9Q-WM5T…"
                autoComplete="off"
                spellCheck={false}
                className="font-mono uppercase placeholder:normal-case"
                aria-invalid={codeError ? "true" : undefined}
                aria-describedby={codeError ? "receive-code-error" : undefined}
              />
              <Button type="submit" variant="secondary" className="shrink-0">
                Open
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            {codeError && (
              <p
                id="receive-code-error"
                role="alert"
                className="mt-2 text-xs text-danger"
              >
                {codeError}
              </p>
            )}
          </form>
        </div>

        {/* Right column: framed transfer ticket dropzone */}
        <div className="rounded-md border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2.5 font-mono text-xs text-muted-foreground">
            <span className="font-medium text-foreground">NEW TRANSFER</span>
            <span>DTLS · P2P</span>
          </div>
          <div className="p-4 sm:p-5">
            <Dropzone onFiles={onFiles} />
          </div>
          <div className="ticket-rule flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground sm:px-5">
            <span>Keep your tab open until transfer completes</span>
            <Link
              href="/send"
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-accent"
            >
              Open queue & options
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Control Plane vs. Data Plane architectural split: replaces generic feature cards
 * with an honest diagram of what touches the server vs. what stays peer-to-peer.
 */
export function ArchitectureSplit() {
  return (
    <section className="border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Private by architecture, not by promise
          </h2>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">
            The signaling server only introduces the two browsers. File contents
            never enter the server’s memory or disk.
          </p>
        </div>

        <div className="mt-8 grid divide-y divide-border overflow-hidden rounded-md border border-border bg-card lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
                01 · Control plane (Signaling)
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Metadata only
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold">
              Ephemeral WebSocket & HTTP handshake
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Exchanges just enough session data for both browsers to locate each
              other and agree on an offer.
            </p>
            <dl className="mt-5 divide-y divide-border border-t border-border text-sm">
              <LedgerRow label="Room identifier" value="60-bit Crockford base32" />
              <LedgerRow label="Manifest preview" value="Filenames, sizes, MIME types" />
              <LedgerRow label="Password check" value="PBKDF2-SHA256 verifier + salt" />
              <LedgerRow label="Retention" value="In-memory only; auto-expires" />
            </dl>
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-accent">
                02 · Data plane (Peer-to-peer)
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-success">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                DTLS encrypted
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold">
              Direct WebRTC DataChannel stream
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Once the recipient clicks Accept, chunks stream directly between
              browsers with backpressure and integrity checks.
            </p>
            <dl className="mt-5 divide-y divide-border border-t border-border text-sm">
              <LedgerRow label="Transport" value="SCTP over DTLS (STUN / TURN)" />
              <LedgerRow label="Flow control" value="Adaptive chunks + buffer watermark" />
              <LedgerRow label="Integrity" value="Streaming SHA-256 per file" />
              <LedgerRow label="Large files" value="IndexedDB or direct disk stream" />
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}

function LedgerRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-xs text-foreground">{value}</dd>
    </div>
  );
}

const CAPABILITIES = [
  {
    name: "Multiple files & duplicates",
    detail: "Queue mixed file types or duplicate names in a single room. Receivers can download individually or bundle as a client-side ZIP.",
  },
  {
    name: "Direct-to-disk streaming",
    detail: "On Chromium browsers, recipients can stream large files straight to a chosen folder without hitting tab memory limits.",
  },
  {
    name: "Explicit path reporting",
    detail: "The transfer screen tells you honestly whether traffic is Direct P2P or Relayed via TURN when strict NAT blocks direct packets.",
  },
  {
    name: "Cross-device handoff",
    detail: "Every transfer room exposes a copyable URL, a 12-character Crockford code, an inline QR code, and native mobile Web Share.",
  },
];

export function SpecLedger({ faqItems }: { faqItems: FaqItem[] }) {
  return (
    <section>
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2">
        <div>
          <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              Built for real transfers
            </h2>
            <Link
              href="/about"
              className="font-mono text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              Architecture
            </Link>
          </div>
          <dl className="divide-y divide-border">
            {CAPABILITIES.map((item) => (
              <div key={item.name} className="py-4">
                <dt className="text-sm font-semibold text-foreground">
                  {item.name}
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {item.detail}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
            <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              Common questions
            </h2>
            <Link
              href="/faq"
              className="font-mono text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              Full FAQ
            </Link>
          </div>
          <div className="divide-y divide-border">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="group py-4 [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold text-foreground marker:content-none">
                  <span>{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-base leading-none text-muted-foreground transition-transform duration-150 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
          <p className="mt-4 inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
            Open-source, self-hostable, zero tracking scripts.
          </p>
        </div>
      </div>
    </section>
  );
}
