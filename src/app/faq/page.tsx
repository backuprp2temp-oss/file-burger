import type { Metadata } from "next";
import { FAQ_ITEMS } from "@/lib/faq";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about File Burger — storage, accounts, file sizes, NAT traversal, encryption and more.",
};

export default function FaqPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="border-b border-border pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">
          Frequently asked questions
        </h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Short, honest answers. No fine print.
        </p>
      </header>

      <section aria-label="Questions" className="mt-6">
        <div className="divide-y divide-border rounded-md border border-border bg-card">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.question}
              className="group px-4 py-4 sm:px-5 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold tracking-tight text-foreground marker:content-none">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="font-mono text-base leading-none text-muted-foreground transition-transform duration-150 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
