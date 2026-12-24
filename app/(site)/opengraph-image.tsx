import { ImageResponse } from "next/og";
import { CHECKLIST_KEYS } from "@/lib/checklist";
import { FREE_CREDITS } from "@/lib/config";
import { ANGLES } from "@/lib/photos/angles";
import { OG_ART, ogFonts, ogTracks } from "@/lib/report/brand-assets";
import { C } from "@/lib/report/colors";
import { en as t } from "@/lib/strings";

// Link preview for the landing and other public pages (WhatsApp, Facebook, X). Built once at build time.
// The painted wall, the headline and one black button. Users run their own inspections, so nothing here may look
// like Treadmark certified the car (brand/reference/logo.md).

export const alt = t.home.metaTitle;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.lime, fontFamily: "Text", color: C.ink }}>
        <img src={ogTracks(1200, 630, 1.05, 890, 450)} alt="" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 760, padding: "60px 0 60px 64px" }}>
          <img src={OG_ART.lockup} alt="" width={Math.round(54 * OG_ART.lockupRatio)} height={54} />
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ fontFamily: "Display", fontSize: 86, lineHeight: 1.02, letterSpacing: -4, maxWidth: 640 }}>{t.home.headline}</div>
            <div style={{ fontSize: 28, lineHeight: 1.4, maxWidth: 460 }}>{t.home.subhead(ANGLES.length, CHECKLIST_KEYS.length)}</div>
          </div>
          <div style={{ display: "flex" }}>
            <div style={{ background: C.ink, color: C.white, padding: "16px 32px", borderRadius: 40, display: "flex", fontSize: 27, fontWeight: 600 }}>{t.home.cta(FREE_CREDITS)}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
