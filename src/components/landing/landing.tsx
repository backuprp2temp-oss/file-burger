"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArchitectureSplit,
  Hero,
  SpecLedger,
} from "@/components/landing/sections";
import { addSelectedFiles } from "@/lib/files/client-store";
import { FAQ_ITEMS } from "@/lib/faq";

export function Landing() {
  const router = useRouter();

  const handleFiles = useCallback(
    (files: File[]) => {
      addSelectedFiles(files);
      router.push("/send");
    },
    [router],
  );

  return (
    <>
      <Hero onFiles={handleFiles} />
      <ArchitectureSplit />
      <SpecLedger faqItems={FAQ_ITEMS.slice(0, 5)} />
    </>
  );
}
