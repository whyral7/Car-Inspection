import type { Metadata } from "next";
import { ArrowRightIcon, ChatIcon, CheckIcon, ChevronDownIcon } from "@/components/icons";
import { Plate } from "@/components/plate";
import { ScoreMeter } from "@/components/score-meter";
import { Tread } from "@/components/tread";
import { Badge, LinkButton, buttonClass } from "@/components/ui";
import { CHECKLIST_KEYS } from "@/lib/checklist";
import { APP_NAME, BUSINESS, CREDIT_PACKS, FREE_CREDITS, SAMPLE_REPORT_PATH } from "@/lib/config";
import { ANGLES, ANGLE_KEYS } from "@/lib/photos/angles";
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
    <div aria-hidden data-theme="light" className="mx-auto w-full max-w-sm rounded-xl bg-bg p-2 text-text shadow-sheet md:rotate-2">
      <div className="overflow-hidden rounded-lg bg-report-bg">
        <div className="grid grid-cols-4 gap-px">
          {ANGLE_KEYS.slice(0, 8).map((key) => (
            // eslint-disable-next-line @next/next/no-img-element -- tiny static drawings
            <img key={key} src={`/sample/${key}.svg`} alt="" width={80} height={60} className="aspect-[4/3] w-full bg-surface-sunken object-cover" />
          ))}
        </div>
        <div className="flex flex-col gap-4 p-4">
          <div>
            <p className="type-caption text-report-facts">{[p.dealer, p.city].join(" · ")}</p>
            <p className="mt-0.5 type-heading-2">{p.car}</p>
            <Plate reg={maskReg(p.reg)} size="md" className="mt-2" />
          </div>
          <ScoreMeter score={Number(p.score)} scoreText={p.score} outOf={p.outOf} grade={p.grade} label="" />
          <ul className="flex flex-col gap-1.5 type-body-sm text-report-facts">
            {p.lines(PHOTOS, CHECKS).map((line) => (
              <li key={line} className="flex items-center gap-2">
                <CheckIcon size={16} className="text-text" />
                {line}
              </li>
            ))}
          </ul>
        </div>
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
  const container = "mx-auto w-full max-w-5xl px-4";
  const sectionTitle = "type-display-lg text-balance";

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Yellow ground (data-theme="signal"): the button turns black and the tread shows tone on tone. */}
      <section data-theme="signal" className="relative overflow-hidden bg-bg text-text">
        <Tread id="hero-tread" scale={2.4} className="[mask-image:linear-gradient(to_top,var(--black),transparent_45%)] md:[mask-image:linear-gradient(to_left,var(--black),transparent_55%)]" />
        <div className={`${container} relative grid items-center gap-10 pt-10 pb-14 md:grid-cols-[1.15fr_1fr] md:gap-12 md:py-20`}>
          <div className="flex flex-col gap-5">
            <p className="caps type-overline">{h.eyebrow}</p>
            <h1 className="type-display-lg text-balance sm:type-display-xl">{h.headline}</h1>
            <p className="max-w-md type-body-lg">{h.subhead(PHOTOS, CHECKS)}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <LinkButton href="/login" size="lg">
                {cta}
              </LinkButton>
              <LinkButton href={SAMPLE_REPORT_PATH} variant="secondary" size="lg" className="bg-transparent">
                {h.sample}
              </LinkButton>
            </div>
            <p className="type-body-sm">{h.ctaNote}</p>
          </div>
          <ReportPreview h={h} />
        </div>
      </section>

      <section className={`${container} py-16 md:py-24`}>
        <h2 className={sectionTitle}>{h.stepsTitle}</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
          {h.steps(PHOTOS).map((step, i) => (
            <li key={step.title} className="flex gap-4 border-t-2 border-text pt-4 md:flex-col md:gap-3">
              <span aria-hidden className="w-8 shrink-0 type-display-lg md:w-auto">
                {i + 1}
              </span>
              <div>
                <h3 className="type-heading-2">{step.title}</h3>
                <p className="mt-1.5 type-body text-text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* The evidence itself: every angle the app asks for, in the order it asks. */}
      <section data-theme="dark" className="bg-bg text-text">
        <div className={`${container} py-16 md:py-24`}>
          <h2 className={sectionTitle}>{h.anglesTitle(PHOTOS)}</h2>
          <p className="mt-3 max-w-prose type-body-lg text-text-muted">{h.anglesBody}</p>
          <ol className="mt-8 grid grid-cols-4 gap-1.5 sm:grid-cols-5 lg:grid-cols-10">
            {ANGLES.map((angle) => (
              <li key={angle.key} className="overflow-hidden rounded-sm bg-highlight">
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static drawings */}
                <img src={`/sample/${angle.key}.svg`} alt={t.photos.angles[angle.key].label} width={160} height={120} loading="lazy" className="aspect-[4/3] w-full object-cover mix-blend-multiply" />
              </li>
            ))}
          </ol>
          <LinkButton href={SAMPLE_REPORT_PATH} variant="secondary" size="lg" className="mt-8 w-full sm:w-auto">
            {h.sample}
            <ArrowRightIcon size={18} />
          </LinkButton>
        </div>
      </section>

      <section className={`${container} py-16 md:py-24`}>
        <h2 className={sectionTitle}>{h.whyTitle}</h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
          {h.why.map((item) => (
            <li key={item.title} className="border-t-2 border-text pt-4">
              <h3 className="type-heading-2">{item.title}</h3>
              <p className="mt-1.5 type-body text-text-muted">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="pricing" className="scroll-mt-16 border-y border-border bg-surface">
        <div className={`${container} py-16 md:py-24`}>
          <h2 className={sectionTitle}>{h.pricingTitle}</h2>
          <p className="mt-3 type-body-lg text-text-muted">{h.pricingSubtitle}</p>
          <ul className="mt-8 grid gap-3 md:grid-cols-3 md:gap-4">
            <li className="flex flex-col rounded-lg border-[1.5px] border-border p-5">
              <h3 className="type-title-sm">{h.free.title}</h3>
              <p className="mt-3 type-display-lg">{h.free.price}</p>
              <p className="mt-1 type-body-sm text-text-muted">{h.free.body(FREE_CREDITS)}</p>
            </li>
            {CREDIT_PACKS.map((pack) => {
              const best = CREDIT_PACKS.length > 1 && pricePerReportPaise(pack) === cheapest;
              return (
                // The best-value pack is a yellow plate; its label is the page's one highlight.
                <li key={pack.key} data-theme={best ? "signal" : undefined} className={`flex flex-col rounded-lg border-[1.5px] p-5 text-text ${best ? "border-bg bg-bg" : "border-border"}`}>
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

      <section className={`${container} py-16 md:py-24`}>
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

      <section data-theme="dark" className="relative overflow-hidden bg-bg text-text">
        <Tread id="final-tread" scale={2.4} className="opacity-60 [mask-image:linear-gradient(to_left,var(--black),transparent_70%)]" />
        <div className={`${container} relative flex flex-col gap-6 py-16 md:flex-row md:items-end md:justify-between md:py-24`}>
          <div>
            <h2 className="max-w-lg type-display-lg text-balance sm:type-display-xl">{h.finalTitle}</h2>
            {BUSINESS.whatsapp && <p className="mt-3 type-body-lg text-text-muted">{h.contactBody}</p>}
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <LinkButton href="/login" size="lg">
              {cta}
            </LinkButton>
            <WhatsappLink h={h} className={buttonClass("secondary", "", false, "lg")} />
          </div>
        </div>
      </section>
    </>
  );
}
