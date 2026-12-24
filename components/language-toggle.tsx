"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useLocale, useT } from "@/components/i18n-provider";
import { setLocale } from "@/lib/i18n.actions";
import type { Locale } from "@/lib/i18n";

/**
 * हिंदी / English switch, on every screen beside the logo (brand book: bilingual by default).
 * It names the language you switch TO, in that language. Saves the choice and re-renders the page.
 */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Locale = locale === "hi" ? "en" : "hi";

  return (
    <button
      type="button"
      lang={next}
      aria-label={t.common.switchToLabel}
      aria-busy={pending || undefined}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-3 type-label text-text-muted transition-colors hover:bg-surface-sunken hover:text-text disabled:opacity-[var(--button-disabled-opacity)] ${className}`}
    >
      <span className="tm-lang-switch">{t.common.switchTo}</span>
    </button>
  );
}
