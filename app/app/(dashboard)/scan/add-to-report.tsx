"use client";

import { useState } from "react";
import { useT } from "@/components/i18n-provider";
import { CarIcon, CheckIcon, PlusIcon, Spinner } from "@/components/icons";
import { BottomSheet, Button, FormError, LinkButton, ListCard, ListRow, useToast } from "@/components/ui";
import type { ScanResult } from "@/lib/obd/scan";
import { addScanToReport } from "./actions";

export type ScanCar = { id: string; reg: string; title: string };

/** Puts the scan on a car's report. Coming from a car's report screen, that car is already chosen. */
export function AddToReport({ scan, cars, carId }: { scan: ScanResult; cars: ScanCar[]; carId: string | null }) {
  const t = useT();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Which scan went to which car, so the button comes back for the next scan.
  const [added, setAdded] = useState<{ scannedAt: string; carId: string } | null>(null);
  const chosen = cars.find((c) => c.id === carId) ?? null;

  async function add(car: ScanCar) {
    setError(null);
    setSaving(car.id);
    try {
      const res = await addScanToReport(car.id, scan);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setAdded({ scannedAt: scan.scannedAt, carId: car.id });
      setOpen(false);
      toast.show({ tone: "success", message: t.obd.report.added(car.reg) });
    } catch {
      setError(navigator.onLine ? t.obd.report.failed : t.common.offline);
    } finally {
      setSaving(null);
    }
  }

  if (added?.scannedAt === scan.scannedAt)
    return (
      <LinkButton href={`/app/cars/${added.carId}/report`} variant="secondary">
        <CheckIcon />
        {t.obd.report.open}
      </LinkButton>
    );

  return (
    <>
      <Button variant="secondary" icon={<PlusIcon />} loading={saving !== null && !open} onClick={() => (chosen ? void add(chosen) : setOpen(true))}>
        {chosen ? t.obd.report.addTo(chosen.reg) : t.obd.report.add}
      </Button>
      {!open && <FormError message={error} />}
      <BottomSheet open={open} onClose={() => setOpen(false)} title={t.obd.report.pick} description={t.obd.report.pickBody} closeLabel={t.common.close}>
        <FormError message={error} />
        {cars.length === 0 ? (
          <LinkButton href="/app/cars/new">{t.obd.report.noCars}</LinkButton>
        ) : (
          <ListCard className="mt-2">
            {cars.map((car) => (
              <ListRow
                key={car.id}
                onClick={() => (saving ? undefined : void add(car))}
                leading={<CarIcon size={20} className="text-text-muted" />}
                title={<span className="type-code-strong">{car.reg}</span>}
                subtitle={car.title || undefined}
                trailing={saving === car.id ? <Spinner /> : undefined}
              />
            ))}
          </ListCard>
        )}
      </BottomSheet>
    </>
  );
}
