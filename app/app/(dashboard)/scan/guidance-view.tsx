"use client";

import { CheckIcon, CopyIcon, SparklesIcon } from "@/components/icons";
import { Badge, Card, FormError, Skeleton, TextAreaField, TextButton, useToast, type BadgeTone } from "@/components/ui";
import type { Guidance, Urgency } from "@/lib/ai/obd-guidance";
import { OBD } from "@/lib/config";
import type { Strings } from "@/lib/strings";

const urgencyTone: Record<Urgency, BadgeTone> = { stop: "danger", soon: "warning", monitor: "warning", none: "success" };

type Props = {
  t: Strings;
  guidance: Guidance | null;
  loading: boolean;
  error: string | null;
  symptoms: string;
  onSymptoms: (s: string) => void;
};

/**
 * The fix steps. Before they're asked for, an optional "what do you notice" box (the button is the
 * screen's primary action, in the bottom bar). After: urgency, then one card per problem.
 */
export function GuidanceView({ t, guidance, loading, error, symptoms, onSymptoms }: Props) {
  const toast = useToast();

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.show({ tone: "success", message: t.obd.copied });
    } catch {
      toast.show({ tone: "error", message: t.common.somethingWrong });
    }
  }

  return (
    <section aria-labelledby="guidance-title" className="flex flex-col gap-3">
      <h2 id="guidance-title" className="px-1 type-heading-2">
        {t.obd.guidanceTitle}
      </h2>

      {!guidance && !loading && (
        <Card className="flex flex-col gap-4">
          <p className="type-body-sm text-text-muted">{t.obd.guidanceIntro}</p>
          <TextAreaField
            label={t.obd.symptoms}
            name="symptoms"
            optional={t.obd.symptomsOptional}
            placeholder={t.obd.symptomsHint}
            maxLength={OBD.symptomsChars}
            value={symptoms}
            onChange={(e) => onSymptoms(e.target.value)}
          />
          <FormError message={error} />
        </Card>
      )}

      {loading && (
        <Card className="flex flex-col gap-3" aria-busy="true">
          <p role="status" className="type-title-sm">
            {t.obd.gettingGuidance}
          </p>
          <p className="type-body-sm text-text-muted">{t.obd.guidanceTime}</p>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </Card>
      )}

      {guidance && (
        <>
          <Card className="flex flex-col gap-3">
            <Badge tone={urgencyTone[guidance.urgency]} className="self-start">
              {t.obd.urgency[guidance.urgency]}
            </Badge>
            <p className="type-body">{guidance.summary}</p>
          </Card>

          {guidance.issues.map((issue, i) => (
            <Card key={i} as="article" className="flex flex-col gap-4">
              <header className="flex flex-col gap-1">
                {issue.codes.length > 0 && <p className="type-code-strong">{issue.codes.join(", ")}</p>}
                <h3 className="type-title-sm">{issue.title}</h3>
                <p className="type-body-sm text-text-muted">{issue.meaning}</p>
              </header>

              {issue.likely_causes.length > 0 && (
                <div>
                  <h4 className="mb-1 caps type-overline text-text-subtle">{t.obd.likelyCauses}</h4>
                  <ul className="flex flex-col gap-1">
                    {issue.likely_causes.map((c, j) => (
                      <li key={j} className="flex items-baseline justify-between gap-3 type-body-sm">
                        <span className="min-w-0">{c.cause}</span>
                        <span className="shrink-0 type-caption text-text-muted">{t.obd.likelihood[c.likelihood]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {issue.checks.length > 0 && (
                <div>
                  <h4 className="mb-2 caps type-overline text-text-subtle">{t.obd.checks}</h4>
                  <ol className="flex flex-col gap-2">
                    {issue.checks.map((c, j) => (
                      <li key={j} className="flex items-start gap-3 type-body-sm">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface-sunken type-code-strong">{j + 1}</span>
                        <span className="min-w-0 pt-0.5">{c}</span>
                      </li>
                    ))}
                  </ol>
                  {issue.diy && (
                    <p className="mt-2 flex items-center gap-2 type-caption-strong">
                      <CheckIcon size={16} />
                      {t.obd.diy}
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-md bg-surface-sunken p-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="caps type-overline text-text-subtle">{t.obd.tellMechanic}</h4>
                  <TextButton onClick={() => copy([issue.codes.join(", "), issue.tell_mechanic].filter(Boolean).join(": "))}>
                    <CopyIcon size={16} />
                    {t.obd.copy}
                  </TextButton>
                </div>
                <p className="type-body-sm">{issue.tell_mechanic}</p>
              </div>
            </Card>
          ))}

          {guidance.buyer_note && (
            <Card tone="warning" padding="sm">
              <p className="type-title-sm">{t.obd.buyerNote}</p>
              <p className="mt-1 type-body-sm">{guidance.buyer_note}</p>
            </Card>
          )}

          <Card tone="muted" padding="sm">
            <p className="type-title-sm">{t.obd.afterRepair}</p>
            <p className="mt-1 type-body-sm">{guidance.after_repair}</p>
          </Card>

          <p className="flex items-start gap-2 px-1 type-caption text-text-muted">
            <SparklesIcon size={16} className="mt-0.5" />
            {t.obd.guidanceNote}
          </p>
          <FormError message={error} />
        </>
      )}
    </section>
  );
}
