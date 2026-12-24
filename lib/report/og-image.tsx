import "server-only";
import { ImageResponse } from "next/og";
import { scoreBars } from "@/lib/score";
import { en as t } from "@/lib/strings";
import { OG_ART, ogFonts } from "./brand-assets";
import { C } from "./colors";
import type { ReportView } from "./view";

// The link preview image WhatsApp shows above a shared report link: 1200x630 PNG, flat colours so it stays
// small (well under WhatsApp's ~300 KB limit). The car's photo, its name and plate, and the score, large
// enough to read in a chat list.

const assets = ogFonts();
const SEGMENTS = [1, 2, 3, 4, 5];

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

function facts(view: ReportView) {
  const f = t.publicReport.ogFacts;
  const checklistItems = (view.checklist?.groups.reduce((n, g) => n + g.items.length, 0) ?? 0) + (view.documents?.items.length ?? 0);
  return [
    view.photos?.length ? f.photos(view.photos.length) : null,
    view.findings ? f.findings(view.findings.length) : null,
    checklistItems ? f.checklist(checklistItems) : null,
  ].filter(Boolean) as string[];
}

/**
 * `logo` and `photo` are data: URIs (PNG or JPEG) or null. With a photo (the report's first, normally the front of the car) it fills a panel on the left, untouched.
 */
export async function reportOgImage(view: ReportView, logo: string | null, photo: string | null, headers?: Record<string, string>) {
  const fonts = await assets;
  const filled = scoreBars(view.score);
  const band = t.publicReport.bands[view.band];
  const dealerLine = [view.dealer.name, view.dealer.city].filter(Boolean).join(" · ");
  const column = photo ? 740 : 1200;
  const pad = photo ? 40 : 56;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.white, fontFamily: "Text", color: C.ink }}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by Satori, not a page
          <img src={photo} alt="" width={460} height={630} style={{ objectFit: "cover" }} />
        )}
        <div style={{ width: column, height: 630, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: `32px ${pad}px 28px` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by Satori, not a page */}
                {logo && <img src={logo} alt="" width={56} height={56} style={{ borderRadius: 8, objectFit: "contain" }} />}
                <div style={{ display: "flex", fontSize: 28, fontWeight: 600 }}>{clip(dealerLine, photo ? 28 : 48)}</div>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- rendered to PNG by Satori, not a page */}
              <img src={OG_ART.lockup} alt="" width={Math.round(32 * OG_ART.lockupRatio)} height={32} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 16 }}>
              <div style={{ display: "flex", fontFamily: "Display", fontSize: photo ? 66 : 88, lineHeight: 1.02, letterSpacing: photo ? -2.6 : -3.6 }}>{clip(view.car.title || view.car.regNumber, photo ? 46 : 56)}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
                <div style={{ display: "flex", border: `2px solid ${C.muted}`, borderRadius: 8, padding: "5px 16px", fontWeight: 600, fontSize: 32, letterSpacing: 2 }}>{view.car.regNumber}</div>
                <div style={{ display: "flex", fontSize: 24, color: C.muted }}>{facts(view).slice(0, photo ? 1 : 3).join("  ·  ")}</div>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", background: C.page, padding: `26px ${pad}px 26px`, height: 244 }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "baseline" }}>
                <span style={{ fontFamily: "Display", fontSize: 196, lineHeight: 0.8, letterSpacing: -7 }}>{view.scoreText}</span>
                <span style={{ fontSize: 44, color: C.muted, marginLeft: 20 }}>{t.publicReport.outOf}</span>
              </div>
              {/* One line at any length: "Below average" beside a photo has to be smaller to clear the score. */}
              <div style={{ display: "flex", fontFamily: "Display", fontSize: photo && band.length > 10 ? 42 : 50, lineHeight: 1, letterSpacing: -1.6, whiteSpace: "nowrap" }}>{band}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {SEGMENTS.map((n) => (
                <div key={n} style={{ flex: 1, height: 7, borderRadius: 4, background: n <= filled ? C.ink : C.border }} />
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", background: C.ink, color: C.white, padding: `0 ${pad}px`, height: 54, fontSize: photo ? 20 : 22, whiteSpace: "nowrap" }}>{t.disclaimer}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts,
      headers,
    },
  );
}
