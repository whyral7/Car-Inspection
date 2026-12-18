import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandHeader } from "@/components/brand-header";
import { LocaleRoot } from "@/components/locale-root";
import { Scanner } from "@/app/app/(dashboard)/scan/scanner";

// The OBD2 scanner without logging in, for trying the demo car or a real adapter in development.
// Fix guidance still needs a signed-in user. Off in production unless SHOW_BRAND_PAGE=1.

export const metadata: Metadata = { title: "Scanner preview", robots: { index: false, follow: false } };

export default function ScannerPreview() {
  if (process.env.NODE_ENV === "production" && process.env.SHOW_BRAND_PAGE !== "1") notFound();
  return (
    <LocaleRoot>
      <BrandHeader href="/dev/scan" homeLabel="Scanner preview" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <Scanner />
      </main>
    </LocaleRoot>
  );
}
