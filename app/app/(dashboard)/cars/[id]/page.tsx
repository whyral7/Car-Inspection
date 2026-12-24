import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { DeleteCar } from "@/components/delete-car";
import { FlashToast } from "@/components/flash-toast";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, PencilIcon } from "@/components/icons";
import { Plate } from "@/components/plate";
import { ScoreMeter } from "@/components/score-meter";
import { StatusBadge } from "@/components/status-badge";
import { BackLink, Card, ListCard, ListRow, LinkButton, StickyBar } from "@/components/ui";
import { isFuel, isTransmission } from "@/lib/cars";
import { carTitle, formatDate, formatDateTime, isPastDate } from "@/lib/format";
import { getT } from "@/lib/i18n.server";
import { CHECKLIST_KEYS } from "@/lib/checklist";
import { inspectionState, type InspectionStep } from "@/lib/inspection";
import { ANGLE_KEYS, REQUIRED_ANGLE_COUNT } from "@/lib/photos/angles";
import { getCurrentProfile } from "@/lib/profile";
import { isFromRc } from "@/lib/rc/source";
import { storedCodes } from "@/lib/obd/scan";
import { formatScore } from "@/lib/score";

const getCar = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await getCurrentProfile();
  // RLS limits this to the user's own cars, so someone else's id is simply not found.
  const { data: car, error } = await supabase.from("cars").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!car) notFound();
  return car;
});

export async function generateMetadata({ params }: PageProps<"/app/cars/[id]">): Promise<Metadata> {
  const car = await getCar((await params).id);
  return { title: car.reg_number };
}

export default async function CarPage({ params }: PageProps<"/app/cars/[id]">) {
  const t = await getT();
  const { id } = await params;
  const car = await getCar(id);
  const { supabase } = await getCurrentProfile();
  const [photosRes, findingsRes, checklistRes, scanRes] = await Promise.all([
    supabase.from("inspection_photos").select("angle_key, ai_status").eq("car_id", car.id),
    supabase.from("findings").select("severity, accepted").eq("car_id", car.id),
    supabase.from("checklist_items").select("item_key, result").eq("car_id", car.id),
    supabase.from("obd_scans").select("codes:scan->codes").eq("car_id", car.id).maybeSingle(),
  ]);
  if (photosRes.error) throw photosRes.error;
  if (findingsRes.error) throw findingsRes.error;
  if (checklistRes.error) throw checklistRes.error;
  if (scanRes.error) throw scanRes.error;

  const state = inspectionState({ status: car.status, photos: photosRes.data, findings: findingsRes.data, checklist: checklistRes.data, codes: storedCodes(scanRes.data?.codes) });
  const findingsCount = findingsRes.data.length;
  const base = `/app/cars/${car.id}`;

  const steps: { key: InspectionStep; href: string; title: string; status: string; done: boolean; warn?: boolean }[] = [
    { key: "photos", href: `${base}/inspect`, title: t.car.stepPhotos, status: t.car.photosTaken(state.photos.done, state.photos.total), done: state.photos.allRequiredDone },
    {
      key: "findings",
      href: `${base}/findings`,
      title: t.car.stepFindings,
      status:
        state.toReview > 0
          ? t.car.findingsToReview(state.toReview)
          : findingsCount > 0
            ? t.car.findingsAccepted(findingsCount)
            : state.photos.allRequiredDone
              ? t.car.findingsNone
              : t.car.findingsWaiting,
      done: state.findingsDone,
      warn: state.toReview > 0,
    },
    { key: "checklist", href: `${base}/checklist`, title: t.car.stepChecklist, status: t.car.checklistProgress(state.checklist.done, state.checklist.total), done: car.status !== "draft" },
    {
      key: "report",
      href: `${base}/report`,
      title: t.car.stepReport,
      status: car.status === "published" ? t.car.reportPublished : car.status === "inspected" ? t.car.reportReady : t.car.reportLocked,
      done: car.status === "published",
    },
  ];

  const nextLabel: Record<InspectionStep, string> = {
    photos: state.photos.done === 0 ? t.car.startInspection : t.car.continueInspection,
    findings: t.car.reviewFindings,
    checklist: t.car.fillChecklist,
    report: car.status === "published" ? t.car.viewReport : t.car.previewReport,
  };
  const nextHref = steps.find((s) => s.key === state.next)!.href;

  const insuranceExpired = car.insurance_valid_upto ? isPastDate(car.insurance_valid_upto) : false;
  const rows: { label: string; value: string | null; warn?: boolean }[] = [
    { label: t.cars.fuel, value: isFuel(car.fuel) ? t.cars.fuels[car.fuel] : car.fuel },
    { label: t.cars.transmission, value: isTransmission(car.transmission) ? t.cars.transmissions[car.transmission] : car.transmission },
    { label: t.cars.year, value: car.year?.toString() ?? null },
    { label: t.cars.owners, value: car.owners ? t.cars.ownerOrdinal(car.owners) : null },
    { label: t.car.odometer, value: car.odometer_km !== null ? t.car.km(car.odometer_km) : null },
    {
      label: t.cars.insurance,
      value: car.insurance_valid_upto && `${formatDate(car.insurance_valid_upto)}${insuranceExpired ? ` (${t.car.expired})` : ""}`,
      warn: insuranceExpired,
    },
    { label: t.car.addedOn, value: formatDateTime(car.created_at) },
  ];

  return (
    <div className="flex flex-1 flex-col gap-6">
      <FlashToast param="saved" message={t.car.saved} />
      <FlashToast param="added" message={t.car.added} />
      <header className="flex flex-col gap-4">
        <BackLink href="/app">{t.car.backToCars}</BackLink>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Plate reg={car.reg_number} size="lg" />
          <StatusBadge status={car.status} t={t} />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="type-heading-1 break-words">{carTitle(car) || car.reg_number}</h1>
          <p className="type-body-sm text-text-muted">{isFromRc(car.rc_raw) ? t.car.fromRc : t.car.enteredManually}</p>
        </div>
      </header>

      {!state.score && state.toReview > 0 && state.checklist.done > 0 && (
        <Card tone="muted" className="type-body-sm text-text-muted">
          {t.car.scoreWaiting(state.toReview)}
        </Card>
      )}

      {state.score && (
        <Card className="flex flex-col gap-3">
          <ScoreMeter
            score={state.score.value}
            scoreText={formatScore(state.score.value)}
            outOf={t.car.scoreOutOf}
            grade={t.publicReport.bands[state.score.band]}
            sub={t.car.score}
            label={`${t.car.score} ${formatScore(state.score.value)}${t.car.scoreOutOf}, ${t.publicReport.bands[state.score.band]}`}
          />
          <p className="type-caption text-text-muted">{state.score.provisional ? t.car.scoreProvisional(state.checklist.done, state.checklist.total) : t.car.scoreHint}</p>
        </Card>
      )}

      <section aria-labelledby="steps-title" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4 px-1">
          <h2 id="steps-title" className="type-heading-2">
            {t.car.steps}
          </h2>
          <p className="type-body-sm text-text-muted tabular">{t.car.stepsDone(state.stepsDone)}</p>
        </div>
        <ListCard>
          {steps.map((step, i) => {
            const current = step.key === state.next && !step.done;
            return (
              <ListRow
                key={step.key}
                href={step.href}
                highlight={current}
                leading={
                  <span
                    // A step is progress, not a rating: done is an ink tick, the current step an ink outline.
                    className={`flex size-8 shrink-0 items-center justify-center rounded-md type-code-strong ${
                      step.done ? "bg-surface-sunken text-text" : current ? "border-[length:var(--border-1-5)] border-text text-text" : "bg-surface-sunken text-text-subtle"
                    }`}
                  >
                    {step.done ? <CheckIcon size={16} /> : i + 1}
                  </span>
                }
                title={step.title}
                subtitle={<span className={step.warn ? "type-caption-strong text-text" : undefined}>{step.status}</span>}
              />
            );
          })}
        </ListCard>
      </section>

      <details className="group rounded-lg bg-surface shadow-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-4 type-title-sm transition-colors hover:bg-surface-sunken sm:px-6 [&::-webkit-details-marker]:hidden">
          {t.car.details}
          <ChevronDownIcon size={20} className="text-text-subtle transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <dl className="divide-y divide-border border-t border-border px-4 sm:px-6">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-wrap justify-between gap-x-4 py-3 type-body-sm">
              <dt className="text-text-muted">{row.label}</dt>
              <dd className={`text-right ${row.warn ? "type-label text-fail" : row.value ? "type-label" : "text-text-subtle"}`}>{row.value ?? t.car.notSet}</dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-border px-4 py-2 sm:px-6">
          <Link href={`${base}/edit`} className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-sm px-2 type-label text-button-ghost-fg transition-colors hover:bg-button-ghost-bg-hover">
            <PencilIcon size={16} />
            {t.car.editDetails}
          </Link>
        </div>
      </details>

      <DeleteCar carId={car.id} regNumber={car.reg_number} published={car.status === "published"} />

      {/* The next step stays in thumb reach, whatever else is on the page. */}
      <StickyBar>
        <LinkButton href={nextHref}>
          {nextLabel[state.next]}
          <ArrowRightIcon size={20} />
        </LinkButton>
        <p className="text-center type-caption text-text-muted">{car.status === "published" ? t.car.publishedHint : t.car.nextHint(ANGLE_KEYS.length, REQUIRED_ANGLE_COUNT, CHECKLIST_KEYS.length)[state.next]}</p>
      </StickyBar>
    </div>
  );
}
