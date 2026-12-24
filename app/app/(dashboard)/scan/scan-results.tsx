"use client";

import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronDownIcon, CrossCircleIcon, MinusIcon } from "@/components/icons";
import { RedFlag } from "@/components/red-flag";
import { Badge, Card, ListCard, type BadgeTone } from "@/components/ui";
import { formatTimestamp } from "@/lib/format";
import type { DtcStatus, MonitorStatus } from "@/lib/obd/dtc";
import { codeHelpKey } from "@/lib/obd/code-help";
import { dtcCategory, dtcTitle, isUrgentCode } from "@/lib/obd/dtc-codes";
import { formatReading } from "@/lib/obd/format";
import type { Reading } from "@/lib/obd/pids";
import { activeCodeCount, summarise, type ScanResult } from "@/lib/obd/scan";
import type { Strings } from "@/lib/strings";

const statusTone: Record<DtcStatus, BadgeTone> = { stored: "danger", pending: "warning", permanent: "neutral" };
// Stored first: they're the confirmed faults. Within a status, codes keep the car's order.
const statusOrder: Record<DtcStatus, number> = { stored: 0, pending: 1, permanent: 2 };

/** The verdict at the top: is the light on, how many codes, and anything that must be said first. */
export function ScanSummary({ scan, t, clearedByYou = false }: { scan: ScanResult; t: Strings; clearedByYou?: boolean }) {
  const s = summarise(scan);
  const active = activeCodeCount(scan);
  const milOn = scan.readiness?.milOn ?? s.stored > 0;
  const urgent = scan.codes.some((c) => c.status !== "permanent" && isUrgentCode(c.code));
  const h = new Map(scan.history.map((r) => [r.key, r.value]));
  const km = h.get("distance_since_clear");
  const warmups = h.get("warmups_since_clear");
  const clean = active === 0 && !milOn;

  return (
    <div className="flex flex-col gap-3">
      <Card tone={clean ? "success" : milOn ? "danger" : "warning"} className="flex items-start gap-4">
        <span className={`mt-0.5 ${clean ? "text-pass" : milOn ? "text-fail" : "text-attention"}`}>
          {clean ? <CheckIcon size={28} /> : milOn ? <CrossCircleIcon size={28} /> : <AlertIcon size={28} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="type-heading-2">{active === 0 ? t.obd.noCodes : t.obd.codeCount(active)}</p>
          <p className="mt-1 type-body-sm text-text">{milOn ? t.obd.milOn : t.obd.milOff}</p>
          {clean && <p className="mt-1 type-body-sm text-text-muted">{t.obd.noCodesBody}</p>}
        </div>
      </Card>
      {urgent && (
        <RedFlag tone="fail" title={t.obd.urgentTitle}>
          {t.obd.urgentBody}
        </RedFlag>
      )}
      {s.recentlyCleared &&
        (clearedByYou ? (
          <Card tone="muted" padding="sm">
            <p className="type-title-sm">{t.obd.clearedByYouTitle}</p>
            <p className="mt-1 type-body-sm">{t.obd.clearedByYouBody}</p>
          </Card>
        ) : (
          <RedFlag tone="attention" title={km === 0 ? t.obd.clearedJust : km !== undefined ? t.obd.clearedTitle(km) : t.obd.clearedWarmups(warmups ?? 0)}>
            <p>{t.obd.clearedBody}</p>
            <p className="mt-1">{t.obd.clearedBuyer}</p>
          </RedFlag>
        ))}
    </div>
  );
}

/** One row per code, with every status it has (a code is often stored and permanent at once). */
/** `buying` words the question for someone buying the car; an owner or dealer sees it as one a buyer may ask. */
export function CodesList({ scan, buying, t }: { scan: ScanResult; buying: boolean; t: Strings }) {
  if (scan.codes.length === 0) return null;
  const byCode = new Map<string, DtcStatus[]>();
  for (const c of scan.codes) byCode.set(c.code, [...(byCode.get(c.code) ?? []), c.status]);
  const rows = [...byCode].map(([code, statuses]) => ({ code, statuses: statuses.sort((a, b) => statusOrder[a] - statusOrder[b]) }));
  rows.sort((a, b) => statusOrder[a.statuses[0]] - statusOrder[b.statuses[0]]);
  return (
    <section aria-labelledby="codes-title" className="flex flex-col gap-2">
      <h2 id="codes-title" className="px-1 type-heading-2">
        {t.obd.codesTitle}
      </h2>
      <ListCard>
        {rows.map(({ code, statuses }) => {
          const title = dtcTitle(code);
          const category = t.obd.categories[dtcCategory(code)];
          const help = t.obd.codeHelp[codeHelpKey(code)];
          return (
            <li key={code} className="flex flex-col gap-1 px-4 py-4 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="type-code-strong">{code}</span>
                <span className="flex flex-wrap justify-end gap-1">
                  {statuses.map((st) => (
                    <Badge key={st} tone={statusTone[st]}>
                      {t.obd.status[st]}
                    </Badge>
                  ))}
                </span>
              </div>
              <p className="type-title-sm">{title ?? category}</p>
              <p className="type-body-sm">{help.means}</p>
              <p className="type-body-sm">
                <b className="type-label">{buying ? t.obd.askSeller : t.obd.buyerMayAsk}:</b> {help.ask}
              </p>
              <p className="type-caption text-text-muted">
                {title ? category : t.obd.unknownCode}. {t.obd.statusHelp[statuses[0]]}
              </p>
            </li>
          );
        })}
      </ListCard>
    </section>
  );
}

/** A section that opens on tap, so the screen leads with the verdict and keeps detail one tap away. */
export function Fold({ title, aside, children, defaultOpen = false }: { title: string; aside?: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-lg bg-surface shadow-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-lg px-4 py-3 sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block type-title-sm">{title}</span>
          {aside && <span className="mt-0.5 block type-caption text-text-muted">{aside}</span>}
        </span>
        <ChevronDownIcon size={20} className="text-text-subtle transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-4 pt-3 pb-4 sm:px-6">{children}</div>
    </details>
  );
}

export function ReadingTable({ readings, t }: { readings: Reading[]; t: Strings }) {
  return (
    <dl className="divide-y divide-border">
      {readings.map((r) => (
        <div key={r.key} className="flex min-h-11 items-center justify-between gap-4 py-2">
          <dt className="type-body-sm text-text-muted">{t.obd.pids[r.key]}</dt>
          <dd className="shrink-0 type-code tabular">{formatReading(t, r)}</dd>
        </div>
      ))}
    </dl>
  );
}

const monitorGlyph: Record<MonitorStatus, ReactNode> = {
  complete: <CheckIcon size={18} className="text-pass" />,
  incomplete: <AlertIcon size={18} className="text-attention" />,
  unsupported: <MinusIcon size={18} className="text-text-subtle" />,
};

export function ScanDetails({ scan, t, clearedByYou = false }: { scan: ScanResult; t: Strings; clearedByYou?: boolean }) {
  const monitors = scan.readiness?.monitors.filter((m) => m.status !== "unsupported") ?? [];
  const done = monitors.filter((m) => m.status === "complete").length;
  return (
    <div className="flex flex-col gap-3">
      {scan.readiness && monitors.length > 0 && (
        <Fold title={t.obd.readinessTitle} aside={t.obd.readinessSummary(done, monitors.length)} defaultOpen={summarise(scan).recentlyCleared && !clearedByYou}>
          <p className="mb-2 type-body-sm text-text-muted">{t.obd.readinessHelp}</p>
          <ul className="divide-y divide-border">
            {monitors.map((m) => (
              <li key={m.key} className="flex min-h-11 items-center gap-3 py-2">
                {monitorGlyph[m.status]}
                <span className="min-w-0 flex-1 type-body-sm">{t.obd.monitors[m.key]}</span>
                <span className={`shrink-0 type-caption-strong ${m.status === "complete" ? "text-text" : "text-text-muted"}`}>{t.obd.monitorStatus[m.status]}</span>
              </li>
            ))}
          </ul>
        </Fold>
      )}

      {scan.freezeFrame && scan.freezeFrame.readings.length > 0 && (
        <Fold title={t.obd.freezeTitle} aside={scan.freezeFrame.code ? t.obd.freezeSummary(scan.freezeFrame.code) : undefined}>
          <ReadingTable readings={scan.freezeFrame.readings} t={t} />
        </Fold>
      )}

      {scan.snapshot.length > 0 && (
        <Fold title={t.obd.liveTitle} aside={t.obd.snapshotHint}>
          <ReadingTable readings={[...scan.snapshot, ...scan.history]} t={t} />
        </Fold>
      )}

      <Fold title={t.obd.carTitle} aside={formatTimestamp(scan.scannedAt)}>
        <dl className="divide-y divide-border">
          {[
            [t.obd.vin, scan.vin ?? t.obd.vinNone, Boolean(scan.vin)],
            [t.obd.battery, scan.batteryVoltage !== null ? `${scan.batteryVoltage.toFixed(1)} V` : "-", true],
            [t.obd.adapter, [t.obd.adapterKind[scan.adapter.kind], scan.adapter.name, scan.adapter.version].filter(Boolean).join(", "), false],
            [t.obd.protocol, scan.adapter.protocol, true],
            [t.obd.scannedAt, formatTimestamp(scan.scannedAt), true],
          ].map(([label, value, mono]) => (
            <div key={String(label)} className="flex min-h-11 items-center justify-between gap-4 py-2">
              <dt className="type-body-sm text-text-muted">{label}</dt>
              <dd className={`min-w-0 text-right break-all ${mono ? "type-code tabular" : "type-body-sm"}`}>{value}</dd>
            </div>
          ))}
        </dl>
      </Fold>
    </div>
  );
}
