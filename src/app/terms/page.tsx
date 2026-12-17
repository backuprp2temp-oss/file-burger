import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service for File Burger.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="border-b border-border pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">
          Terms of service
        </h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Plain-language terms for using File Burger.
        </p>
      </header>

      <div className="mt-8 max-w-[65ch] space-y-8 text-sm leading-relaxed text-muted-foreground">
        <section>
          <h2 className="text-base font-semibold text-foreground">The service</h2>
          <p className="mt-2">
            File Burger is a browser-based tool that helps two people transfer
            files directly between their browsers. The service is provided as
            open-source software you can self-host. It is provided “as is”,
            without warranty of any kind.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            Your responsibility
          </h2>
          <p className="mt-2">
            You are responsible for the files you send and for complying with
            the laws that apply to you. Don’t use File Burger to send unlawful
            content, malware, or material you don’t have the right to share.
            Don’t attempt to abuse, overload, or attack the service.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">
            Transfers and availability
          </h2>
          <p className="mt-2">
            Transfers only work while both browsers are online with the
            transfer page open. Transfer sessions are ephemeral and expire
            automatically. The signaling server may rate-limit or refuse
            requests to prevent abuse. Availability of a self-hosted instance
            depends on your infrastructure.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">Privacy</h2>
          <p className="mt-2">
            File contents never pass through the application server. See the{" "}
            <Link
              href="/privacy"
              className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
            >
              privacy policy
            </Link>{" "}
            for details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-foreground">Liability</h2>
          <p className="mt-2">
            To the maximum extent permitted by law, the authors of File Burger
            are not liable for any damages or data loss arising from the use of
            this software. Always keep your own copy of important files.
          </p>
        </section>
      </div>
    </div>
  );
}
