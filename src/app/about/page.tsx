import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "File Burger sends files directly from your browser to another browser — peer-to-peer, encrypted, with nothing stored in between.",
};

const steps = [
  {
    code: "01",
    title: "Pick files",
    description:
      "Drag files into the page, browse for them, or paste from your clipboard. Files of any size and type work — they’re never uploaded to a server. Nothing leaves your device until someone accepts the transfer.",
  },
  {
    code: "02",
    title: "Share the link",
    description:
      "File Burger creates a transfer session with a non-guessable 12-character code, a share URL, and an inline QR code. Optionally require a password — derived locally in your browser.",
  },
  {
    code: "03",
    title: "Transfer directly",
    description:
      "When the recipient opens the link and accepts, the two browsers negotiate a WebRTC connection and files flow straight between them, chunk by chunk, encrypted with DTLS.",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="border-b border-border pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">
          How File Burger works
        </h1>
        <p className="mt-2.5 max-w-[62ch] text-base leading-relaxed text-muted-foreground">
          Drop files, share the link, and stream straight from browser to
          browser. No intermediary storage, no upload queue.
        </p>
      </header>

      <section aria-label="Sequence" className="mt-8">
        <ol className="divide-y divide-border rounded-md border border-border bg-card">
          {steps.map((step) => (
            <li
              key={step.title}
              className="grid gap-2 p-5 sm:grid-cols-[3.5rem_1fr] sm:gap-4"
            >
              <span className="font-mono text-sm font-semibold text-accent">
                {step.code}
              </span>
              <div>
                <h2 className="text-base font-semibold tracking-tight">
                  {step.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Under the hood" className="mt-10">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Under the hood
        </h2>
        <div className="mt-4 max-w-[65ch] space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            File Burger uses WebRTC DataChannels for the actual transfer. A
            lightweight signaling server (WebSocket, with an HTTP polling
            fallback) exchanges only the metadata needed to establish the
            connection — session descriptions and ICE candidates. It never
            receives file contents.
          </p>
          <p>
            Files are read in chunks that adapt to network conditions, with
            backpressure so the sender never outpaces the receiver. Every file
            is hashed (SHA-256) while streaming and verified on the receiving
            side. Received data is held in memory, in IndexedDB, or streamed
            straight to disk depending on size and browser support.
          </p>
          <p>
            Most connections are direct thanks to STUN. Networks that block
            direct connections use a TURN relay when configured — the transfer
            screen always tells you honestly which path you got.
          </p>
          <p className="flex items-start gap-2 rounded-md border border-border bg-card p-3.5 text-foreground">
            <KeyRound
              className="mt-0.5 h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <span>
              Passwords are verified without the server ever seeing them: your
              browser derives a PBKDF2-SHA256 verifier locally, and only that
              verifier is checked.
            </span>
          </p>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/send"
          className="inline-flex h-11 items-center justify-center rounded-md bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-strong"
        >
          Send your first transfer
        </Link>
        <Link
          href="/faq"
          className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          Read the FAQ
        </Link>
      </div>
    </div>
  );
}
