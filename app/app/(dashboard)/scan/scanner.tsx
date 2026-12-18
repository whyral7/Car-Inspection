"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/components/i18n-provider";
import { CheckIcon, ChevronRightIcon, GaugeIcon, PlugIcon, RefreshIcon, SparklesIcon, TrashIcon } from "@/components/icons";
import { Badge, Button, Card, ConfirmSheet, FormError, ListCard, ListRow, PageHeader, StickyBar, TextButton, useToast } from "@/components/ui";
import type { Guidance } from "@/lib/ai/obd-guidance";
import { OBD } from "@/lib/config";
import { formatTimestamp } from "@/lib/format";
import { DemoCar, DemoTransport } from "@/lib/obd/demo";
import { Elm327, ElmError } from "@/lib/obd/elm327";
import { clearSavedScans, loadScans, restoreScans, saveScan, type SavedScan } from "@/lib/obd/history";
import { activeCodeCount, clearCodes, livePidKeys, runScan, SCAN_STEPS, type ScanProgress, type ScanResult } from "@/lib/obd/scan";
import { TransportError, type ObdTransport } from "@/lib/obd/transport";
import { canUseBle, canUseSerial, openBle, openSerial } from "@/lib/obd/transports";
import type { Strings } from "@/lib/strings";
import type { GuidanceResponse } from "@/app/api/obd/guidance/route";
import { GuidanceView } from "./guidance-view";
import { LiveView } from "./live-view";
import { CodesList, ScanDetails, ScanSummary } from "./scan-results";

type Link = "serial" | "ble" | "demo";
type Phase = "start" | "scanning" | "results" | "live";

/** Turns anything a connect or scan can throw into one sentence: what happened, then what to do. */
function errorMessage(t: Strings, e: unknown): string | null {
  if (e instanceof TransportError) return e.reason === "cancelled" ? null : t.obd.errors[e.reason];
  if (e instanceof ElmError) return t.obd.errors[e.reason];
  return t.obd.errors.adapter;
}

export function Scanner() {
  const t = useT();
  const toast = useToast();
  const [phase, setPhase] = useState<Phase>("start");
  const [progress, setProgress] = useState<ScanProgress | null>(null);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [guidance, setGuidance] = useState<Guidance | null>(null);
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidanceError, setGuidanceError] = useState<string | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  // Set when the codes were cleared from this screen, so the next scan doesn't warn about a clear the user made.
  const [clearedByYou, setClearedByYou] = useState(false);
  const [history, setHistory] = useState<SavedScan[]>([]);
  // Feature detection runs after hydration; until then the start screen assumes a capable browser.
  const [support, setSupport] = useState({ serial: true, ble: true, checked: false });
  const elmRef = useRef<Elm327 | null>(null);
  // The adapter the live view polls; set when it opens, so render never reads the ref.
  const [liveElm, setLiveElm] = useState<Elm327 | null>(null);
  const linkRef = useRef<Link | null>(null);

  useEffect(() => {
    // Reading localStorage and navigator has to wait until the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHistory(loadScans());
    setSupport({ serial: canUseSerial(), ble: canUseBle(), checked: true });
    return () => {
      void elmRef.current?.close();
    };
  }, []);

  // Each phase starts at the top, so the verdict is the first thing seen.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase]);

  const dropLink = useCallback(async () => {
    const elm = elmRef.current;
    elmRef.current = null;
    setConnected(false);
    setLiveElm(null);
    await elm?.close();
  }, []);

  const scanNow = useCallback(
    async (elm: Elm327) => {
      setPhase("scanning");
      setProgress({ step: "connect", done: 0, total: SCAN_STEPS.length });
      const result = await runScan(elm, setProgress, linkRef.current === "demo");
      setScan(result);
      setGuidance(null);
      setGuidanceError(null);
      setHistory(saveScan(result));
      setPhase("results");
    },
    [],
  );

  const fail = useCallback(
    async (e: unknown) => {
      await dropLink();
      const message = errorMessage(t, e);
      setError(message);
      setPhase(scan ? "results" : "start");
    },
    [dropLink, scan, t],
  );

  async function connect(link: Link) {
    setError(null);
    setProgress({ step: "connect", done: 0, total: SCAN_STEPS.length });
    setPhase("scanning");
    let transport: ObdTransport;
    try {
      transport = link === "serial" ? await openSerial() : link === "ble" ? await openBle() : new DemoTransport(new DemoCar(), { latencyMs: 35 });
    } catch (e) {
      setPhase(scan ? "results" : "start");
      setError(errorMessage(t, e));
      return;
    }
    const elm = new Elm327(transport);
    elmRef.current = elm;
    setClearedByYou(false);
    linkRef.current = link;
    elm.onLost(() => {
      if (elmRef.current !== elm) return;
      elmRef.current = null;
      setConnected(false);
      setLiveElm(null);
      setPhase((p) => (p === "live" ? "results" : p));
      toast.show({ tone: "error", message: t.obd.errors.lost });
    });
    try {
      await elm.init();
      setConnected(true);
      await scanNow(elm);
    } catch (e) {
      await fail(e);
    }
  }

  async function rescan() {
    const elm = elmRef.current;
    if (!elm) return;
    setError(null);
    try {
      await scanNow(elm);
    } catch (e) {
      await fail(e);
    }
  }

  async function stopScan() {
    await dropLink();
    setPhase(scan ? "results" : "start");
  }

  async function clear(): Promise<string | null> {
    const elm = elmRef.current;
    if (!elm) return t.obd.errors.lost;
    try {
      if (!(await clearCodes(elm))) return t.obd.clearFailed;
    } catch (e) {
      return errorMessage(t, e) ?? t.obd.clearFailed;
    }
    toast.show({ tone: "success", message: t.obd.cleared });
    setClearedByYou(true);
    setConfirmClear(false);
    void rescan();
    return null;
  }

  async function disconnect() {
    await dropLink();
    toast.show({ tone: "info", message: t.obd.disconnected });
  }

  async function askGuidance() {
    if (!scan) return;
    if (!navigator.onLine) {
      setGuidanceError(t.common.offline);
      return;
    }
    setGuidanceLoading(true);
    setGuidanceError(null);
    try {
      const res = await fetch("/api/obd/guidance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ scan, symptoms: symptoms.trim() || null }),
      });
      const body = (await res.json().catch(() => ({ error: "failed" }))) as GuidanceResponse;
      if ("guidance" in body) {
        setGuidance(body.guidance);
        setHistory(saveScan(scan, body.guidance));
      } else if (body.error === "limit") setGuidanceError(t.obd.guidanceErrors.limit(OBD.maxGuidancePerDay));
      else if (body.error === "unavailable") setGuidanceError(t.obd.guidanceErrors.unavailable);
      else setGuidanceError(res.status === 401 ? t.common.serverError : t.obd.guidanceErrors.failed);
    } catch {
      setGuidanceError(t.common.somethingWrong);
    } finally {
      setGuidanceLoading(false);
    }
  }

  function openSaved(saved: SavedScan) {
    setClearedByYou(false);
    setScan(saved.scan);
    setGuidance(saved.guidance);
    setGuidanceError(null);
    setError(null);
    setPhase("results");
  }

  function startOver() {
    void dropLink();
    setScan(null);
    setGuidance(null);
    setError(null);
    setPhase("start");
  }

  const liveKeys = useMemo(() => (scan ? livePidKeys(scan.supportedPids) : []), [scan]);
  const onLiveError = useCallback((e: unknown) => void fail(e), [fail]);
  const primaryLink: Link = support.serial ? "serial" : "ble";
  const unsupported = support.checked && !support.serial && !support.ble;
  const activeCodes = scan ? activeCodeCount(scan) : 0;
  const canClear = connected && scan !== null && (activeCodes > 0 || Boolean(scan.readiness?.milOn));

  // ---- Start ----
  if (phase === "start") {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <PageHeader back={{ href: "/app", label: t.car.backToCars }} title={t.obd.title} description={t.obd.intro} />

        {unsupported ? (
          <Card tone="warning">
            <p className="type-title-sm">{t.obd.unsupportedTitle}</p>
            <p className="mt-1 type-body-sm">{t.obd.unsupportedBody}</p>
          </Card>
        ) : (
          <Card>
            <h2 className="mb-3 type-heading-2">{t.obd.before}</h2>
            <ol className="flex flex-col gap-3">
              {t.obd.steps.map((step, i) => (
                <li key={step} className="flex items-start gap-3 type-body-sm">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-surface-sunken type-code-strong">{i + 1}</span>
                  <span className="min-w-0 pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        )}

        <FormError message={error} />
        {error && !unsupported && <p className="-mt-3 px-1 type-caption text-text-muted">{primaryLink === "serial" ? t.obd.pickerHint : t.obd.oldChrome}</p>}

        {history.length > 0 && (
          <section aria-labelledby="earlier-title" className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-4 px-1">
              <h2 id="earlier-title" className="type-heading-2">
                {t.obd.earlier}
              </h2>
              <TextButton
                tone="muted"
                onClick={() => {
                  const removed = history;
                  clearSavedScans();
                  setHistory([]);
                  toast.show({
                    tone: "info",
                    message: t.obd.earlierDeleted,
                    action: {
                      label: t.obd.undo,
                      onClick: () => {
                        restoreScans(removed);
                        setHistory(removed);
                      },
                    },
                  });
                }}
              >
                <TrashIcon size={16} />
                <span className="sr-only">{t.obd.deleteEarlier}</span>
              </TextButton>
            </div>
            <ListCard>
              {history.map((h) => (
                <ListRow
                  key={h.scan.scannedAt}
                  onClick={() => openSaved(h)}
                  leading={<GaugeIcon size={20} className="text-text-muted" />}
                  title={t.obd.earlierRow(activeCodeCount(h.scan))}
                  subtitle={[formatTimestamp(h.scan.scannedAt), h.scan.demo ? t.obd.demoBadge : null].filter(Boolean).join(" · ")}
                />
              ))}
            </ListCard>
          </section>
        )}

        <div className="flex flex-col items-start gap-1">
          {support.serial && support.ble && (
            <TextButton onClick={() => void connect("ble")}>
              {t.obd.connectBle}
              <ChevronRightIcon size={16} />
            </TextButton>
          )}
          <TextButton tone="muted" onClick={() => void connect("demo")}>
            {t.obd.tryDemo}
            <ChevronRightIcon size={16} />
          </TextButton>
        </div>

        {!unsupported && (
          <StickyBar>
            <Button icon={<PlugIcon />} onClick={() => void connect(primaryLink)}>
              {t.obd.connect}
            </Button>
          </StickyBar>
        )}
      </div>
    );
  }

  // ---- Scanning ----
  if (phase === "scanning") {
    const done = progress?.done ?? 0;
    return (
      <div className="flex flex-1 flex-col gap-6">
        <PageHeader title={t.obd.scanning} description={t.obd.scanTime} />
        <Card>
          <ol className="flex flex-col gap-3" aria-live="polite">
            {SCAN_STEPS.map((s, i) => {
              const state = i < done ? "done" : i === done ? "now" : "later";
              return (
                <li key={s} aria-current={state === "now" ? "step" : undefined} className="flex min-h-8 items-center gap-3">
                  <span className={`flex size-6 shrink-0 items-center justify-center rounded-sm ${state === "done" ? "bg-progress-fill text-on-accent" : "bg-surface-sunken"}`}>
                    {state === "done" ? <CheckIcon size={16} /> : state === "now" ? <span className="size-2 animate-pulse rounded-2xs bg-progress-fill" /> : null}
                  </span>
                  <span className={state === "later" ? "type-body-sm text-text-subtle" : state === "now" ? "type-title-sm" : "type-body-sm"}>{t.obd.progress[s]}</span>
                </li>
              );
            })}
          </ol>
        </Card>
        <StickyBar step={t.common.stepOf(Math.min(done + 1, SCAN_STEPS.length), SCAN_STEPS.length)} title={t.obd.progress[progress?.step ?? "connect"]} progress={done / SCAN_STEPS.length}>
          <Button variant="secondary" onClick={() => void stopScan()}>
            {t.obd.stop}
          </Button>
        </StickyBar>
      </div>
    );
  }

  if (!scan) return null;

  // ---- Live ----
  if (phase === "live" && liveElm) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <PageHeader title={t.obd.liveTitle} />
        <LiveView elm={liveElm} keys={liveKeys} initial={scan.snapshot} t={t} onError={onLiveError} />
        <StickyBar>
          <Button
            onClick={() => {
              setLiveElm(null);
              setPhase("results");
            }}
          >
            {t.obd.liveStop}
          </Button>
        </StickyBar>
      </div>
    );
  }

  // ---- Results ----
  const hasFault = activeCodes > 0 || Boolean(scan.readiness?.milOn);
  // The bottom bar holds the one next step: fix steps while a fault has none, else scan again or connect.
  const guidanceIsPrimary = hasFault && !guidance;
  const primary = guidanceIsPrimary ? (
      <Button icon={<SparklesIcon />} loading={guidanceLoading} onClick={() => void askGuidance()}>
        {guidanceLoading ? t.obd.gettingGuidance : t.obd.getGuidance}
      </Button>
    ) : connected ? (
      <Button icon={<RefreshIcon />} onClick={() => void rescan()}>
        {t.obd.scanAgain}
      </Button>
    ) : (
      <Button icon={<PlugIcon />} onClick={() => void connect(linkRef.current ?? primaryLink)}>
        {t.obd.connect}
      </Button>
    );

  return (
    <div className="flex flex-1 flex-col gap-6">
      <PageHeader
        back={{ href: "/app", label: t.car.backToCars }}
        title={t.obd.results}
        meta={formatTimestamp(scan.scannedAt)}
        aside={scan.demo ? <Badge tone="highlight" onPage>{t.obd.demoBadge}</Badge> : undefined}
      />
      {!connected && <p className="-mt-3 type-body-sm text-text-muted">{t.obd.savedScan}</p>}
      <FormError message={error} />

      <ScanSummary scan={scan} t={t} clearedByYou={clearedByYou} />
      <CodesList scan={scan} t={t} />
      {(hasFault || guidance) && (
        <GuidanceView t={t} guidance={guidance} loading={guidanceLoading} error={guidanceError} symptoms={symptoms} onSymptoms={setSymptoms} />
      )}
      {guidance && !guidanceLoading && (
        <TextButton className="-mt-3 self-start" onClick={() => setGuidance(null)}>
          {t.obd.guidanceAgain}
        </TextButton>
      )}
      <ScanDetails scan={scan} t={t} clearedByYou={clearedByYou} />

      {/* Secondary actions, below the detail and away from the thumb's resting place. */}
      <div className="flex flex-col gap-2">
        {connected && liveKeys.length > 0 && (
          <Button
            variant="secondary"
            icon={<GaugeIcon />}
            onClick={() => {
              setLiveElm(elmRef.current);
              setPhase("live");
            }}
          >
            {t.obd.liveStart}
          </Button>
        )}
        {connected && guidanceIsPrimary && (
          <Button variant="secondary" icon={<RefreshIcon />} onClick={() => void rescan()}>
            {t.obd.scanAgain}
          </Button>
        )}
        {canClear && (
          <Button variant="danger" onClick={() => setConfirmClear(true)}>
            {t.obd.clear}
          </Button>
        )}
        {connected ? (
          <Button variant="ghost" onClick={() => void disconnect()}>
            {t.obd.disconnect}
          </Button>
        ) : (
          <Button variant="ghost" onClick={startOver}>
            {t.common.back}
          </Button>
        )}
      </div>

      <ConfirmSheet
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={t.obd.clearTitle}
        description={t.obd.clearBody}
        confirmLabel={t.obd.clearConfirm}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        onConfirm={clear}
        errorFallback={t.obd.clearFailed}
      />

      <StickyBar>{primary}</StickyBar>
    </div>
  );
}
