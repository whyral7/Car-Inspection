import type { Metadata } from "next";
import { ArrowRightIcon, ChatIcon, CheckIcon, ChevronDownIcon } from "@/components/icons";
import { Plate } from "@/components/plate";
import { ScoreMeter } from "@/components/score-meter";
import { Photo } from "@/components/photo";
import { Tracks } from "@/components/tracks";
import { Badge, LinkButton, buttonClass } from "@/components/ui";
import { CHECKLIST_KEYS } from "@/lib/checklist";
import { APP_NAME, BUSINESS, CREDIT_PACKS, FREE_CREDITS, SAMPLE_REPORT_PATH } from "@/lib/config";
import { ANGLES, ANGLE_KEYS } from "@/lib/photos/angles";
import { samplePhoto } from "@/lib/report/sample";
import { maskReg } from "@/lib/report/view";
import { pricePerReportPaise } from "@/lib/credits/packs";
import { formatRupees } from "@/lib/format";
import { supportWhatsappHref } from "@/lib/site";
import { getT } from "@/lib/i18n.server";
import { en, type Strings } from "@/lib/strings";

type Home = Strings["home"];

const PHOTOS = ANGLES.length;
const CHECKS = CHECKLIST_KEYS.length;
const META_DESCRIPTION = en.home.metaDescription(PHOTOS, FREE_CREDITS);

// Search engines and link previews get the English title and description.
export const metadata: Metadata = {
  title: { absolute: en.home.metaTitle },
  description: META_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: en.home.metaTitle, description: META_DESCRIPTION, url: "/" },
  twitter: { title: en.home.metaTitle, description: META_DESCRIPTION },
};

/** "Chat on WhatsApp". Only shown once BUSINESS.whatsapp is set, so it never leads to a placeholder page. */
function WhatsappLink({ h, className }: { h: Home; className: string }) {
  if (!BUSINESS.whatsapp) return null;
  return (
    <a href={supportWhatsappHref()} className={className} target="_blank" rel="noopener">
      <ChatIcon size={18} />
      {h.whatsapp}
    </a>
  );
}

/** A small static picture of a report, so visitors see what buyers get before tapping the sample. */
function ReportPreview({ h }: { h: Home }) {
  const p = h.preview;
  return (
    <div aria-hidden className="mx-auto w-full max-w-sm overflow-hidden rounded-lg bg-report-bg shadow-sheet">
      <Photo name="detail" alt="" width={900} height={675} className="aspect-[4/3] w-full" />
      <div className="grid grid-cols-4 gap-1 pt-1">
        {ANGLE_KEYS.slice(0, 4).map((key) => (
          // eslint-disable-next-line @next/next/no-img-element -- small static files
          <img key={key} src={samplePhoto(key)} alt="" width={160} height={120} loading="lazy" className="aspect-[4/3] w-full bg-surface-sunken object-cover" />
        ))}
      </div>
      <div className="flex flex-col gap-6 p-5">
        <div>
          <p className="type-caption text-report-facts">{[p.dealer, p.city].join(" · ")}</p>
          <p className="mt-1 type-heading-2">{p.car}</p>
          <Plate reg={maskReg(p.reg)} size="sm" className="mt-2.5" />
        </div>
        <ScoreMeter score={Number(p.score)} scoreText={p.score} outOf={p.outOf} grade={p.grade} label="" />
        <ul className="flex flex-col gap-1.5 border-t border-border pt-4 type-body-sm text-report-facts">
          {p.lines(PHOTOS, CHECKS).map((line) => (
            <li key={line} className="flex items-center gap-2">
              <CheckIcon size={16} className="text-text" />
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default async function HomePage() {
  // In the visitor's language (the saved choice, else the phone's language), like the app.
  const t = await getT();
  const h = t.home;
  const cta = h.cta(FREE_CREDITS);
  const cheapest = Math.min(...CREDIT_PACKS.map(pricePerReportPaise));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: APP_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Android, iOS, Web",
    description: h.metaDescription(PHOTOS, FREE_CREDITS),
    offers: CREDIT_PACKS.map((pack) => ({ "@type": "Offer", name: h.packTitle(pack.credits), price: pack.pricePaise / 100, priceCurrency: "INR" })),
  };
  const container = "mx-auto w-full max-w-6xl px-4";
  const sectionTitle = "type-display-lg text-balance";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* The wall. The photograph is light in both themes, so its words stay ink (data-theme="lime"). */}
      <section data-theme="lime" className="relative isolate flex min-h-[min(calc(100svh-3.5rem),165vw)] flex-col overflow-hidden bg-bg text-text md:min-h-[min(calc(100svh-3.5rem),56.25vw)]">
        <Photo name="hero" wide="hero-wide" alt={h.heroAlt} width={960} height={1600} eager className="absolute inset-0 -z-10 size-full object-[50%_100%]" />
        <div className={`${container} flex flex-1 flex-col pt-7 pb-6 md:justify-center md:gap-8 md:py-16`}>
          <div className="flex max-w-[17rem] flex-col gap-3 min-[400px]:max-w-xs md:max-w-md lg:max-w-lg">
            <h1 className="max-w-xs type-display-lg xl:max-w-none xl:type-display-xl">{h.headline}</h1>
            <p className="max-w-[13rem] type-body-sm md:max-w-[15rem] lg:max-w-sm lg:type-body-lg">{h.subhead(PHOTOS, CHECKS)}</p>
          </div>
          <div className="mt-auto flex flex-col items-center gap-1 md:mt-0 md:items-start lg:flex-row lg:items-center lg:gap-4">
            <LinkButton href="/login" size="lg" className="w-full md:w-auto">
              {cta}
            </LinkButton>
            <LinkButton href={SAMPLE_REPORT_PATH} variant="ghost" size="lg">
              {h.sample}
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-surface">
        <div className={`${container} grid items-center gap-10 py-16 md:grid-cols-2 md:gap-16 md:py-28`}>
          <div className="flex flex-col items-start gap-4">
            <h2 className={sectionTitle}>{h.reportTitle}</h2>
            <p className="max-w-md type-body-lg text-text-muted">{h.reportBody}</p>
            <LinkButton href={SAMPLE_REPORT_PATH} variant="secondary" className="mt-2">
              {h.sample}
              <ArrowRightIcon size={18} />
            </LinkButton>
          </div>
          <ReportPreview h={h} />
        </div>
      </section>

      <section className={`${container} py-16 md:py-28`}>
        <h2 className={sectionTitle}>{h.stepsTitle}</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-8">
          {h.steps(PHOTOS).map((step, i) => (
            <li key={step.title} className="border-t border-border-control pt-4">
              <span aria-hidden className="type-body text-text-muted tabular">
                {i + 1}
              </span>
              <h3 className="mt-4 type-heading-2">{step.title}</h3>
              <p className="mt-2 max-w-prose type-body text-text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* The evidence itself: every angle the app asks for, in the order it asks. */}
      <section data-theme="dark" className="bg-bg text-text">
        <div className={`${container} py-16 md:py-28`}>
          <h2 className={sectionTitle}>{h.anglesTitle(PHOTOS)}</h2>
          <p className="mt-4 max-w-prose type-body-lg text-text-muted">{h.anglesBody}</p>
          <ol className="mt-10 grid grid-cols-4 gap-1 sm:grid-cols-5 md:gap-1.5">
            {ANGLES.map((angle) => (
              <li key={angle.key}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small static files */}
                <img src={samplePhoto(angle.key)} alt={t.photos.angles[angle.key].label} width={320} height={240} loading="lazy" className="aspect-[4/3] w-full rounded-xs object-cover" />
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${container} py-16 md:py-28`}>
        <h2 className={sectionTitle}>{h.whyTitle}</h2>
        <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-8">
          {h.why.map((item) => (
            <li key={item.title} className="border-t border-border-control pt-4">
              <h3 className="type-heading-2">{item.title}</h3>
              <p className="mt-2 type-body text-text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="scroll-mt-16 border-y border-border bg-surface">
        <div className={`${container} py-16 md:py-28`}>
          <h2 className={sectionTitle}>{h.pricingTitle}</h2>
          <p className="mt-3 type-body-lg text-text-muted">{h.pricingSubtitle}</p>
          <ul className="mt-8 grid gap-3 md:grid-cols-3 md:gap-4">
            <li className="flex flex-col rounded-lg border border-border p-5">
              <h3 className="type-title-sm">{h.free.title}</h3>
              <p className="mt-3 type-display-lg">{h.free.price}</p>
              <p className="mt-1 type-body-sm text-text-muted">{h.free.body(FREE_CREDITS)}</p>
            </li>
            {CREDIT_PACKS.map((pack) => {
              const best = CREDIT_PACKS.length > 1 && pricePerReportPaise(pack) === cheapest;
              return (
                // The best-value pack has the ink edge; its label is the page's one highlight.
                <li key={pack.key} className={`flex flex-col rounded-lg border p-5 ${best ? "border-text" : "border-border"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="type-title-sm">{h.packTitle(pack.credits)}</h3>
                    {best && <Badge tone="highlight">{h.bestValue}</Badge>}
                  </div>
                  <p className="mt-3 type-display-lg">₹{formatRupees(pack.pricePaise)}</p>
                  <p className="mt-1 type-body-sm text-text-muted">{h.perReport(formatRupees(pricePerReportPaise(pack)))}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className={`${container} py-16 md:py-28`}>
        <h2 className={sectionTitle}>{h.faqTitle}</h2>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {h.faq(FREE_CREDITS, String(Math.floor(cheapest / 100))).map((item) => (
            <details key={item.q} className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 type-title-sm transition-colors hover:text-text-muted [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDownIcon size={20} className="shrink-0 text-text-muted transition-transform group-open:rotate-180" />
              </summary>
              <p className="max-w-prose pb-5 type-body text-text-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 type-caption text-balance text-text-muted">{t.disclaimer}</p>
      </section>

      {/* The painting once more, flat this time: it runs from the ground up and off the page. */}
      <section data-theme="lime" className="relative isolate overflow-hidden bg-bg text-text">
        <Tracks crop="tall" className="absolute right-0 bottom-0 -z-10 w-full md:w-1/2 lg:hidden" />
        <Tracks className="absolute inset-y-0 right-0 -z-10 hidden h-full w-3/5 lg:block" />
        <div className={`${container} flex flex-col gap-6 pt-16 pb-[92vw] md:py-36`}>
          <h2 className="max-w-md type-display-lg md:type-display-xl">{h.finalTitle}</h2>
          {BUSINESS.whatsapp && <p className="max-w-sm type-body-lg">{h.contactBody}</p>}
          <div className="flex flex-col items-start gap-3 sm:flex-row">
            <LinkButton href="/login" size="lg">
              {cta}
            </LinkButton>
            <WhatsappLink h={h} className={buttonClass("secondary", "", false, "lg")} />
          </div>
          <p className="type-body-sm">{h.ctaNote}</p>
        </div>
      </section>
    </>
  );
}
