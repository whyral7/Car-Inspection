import { ImageResponse } from "next/og";
import { CHECKLIST_KEYS } from "@/lib/checklist";
import { FREE_CREDITS } from "@/lib/config";
import { ANGLES } from "@/lib/photos/angles";
import { OG_ART, ogFonts, ogTread } from "@/lib/report/brand-assets";
import { C } from "@/lib/report/colors";
import { en as t } from "@/lib/strings";

// Link preview for the landing and other public pages (WhatsApp, Facebook, X). Built once at build time.
// Yellow ground, tread pattern, one black button. Users run their own inspections, so nothing here may look
// like Treadmark certified the car (brand/reference/logo.md).

export const alt = t.home.metaTitle;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.yellow, fontFamily: "Text", color: C.ink }}>
        <img src={ogTread(300, 630, 3)} alt="" width={300} height={630} style={{ position: "absolute", right: 0, top: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 900, padding: "56px 0 56px 64px" }}>
          <img src={OG_ART.lockupOnYellow} alt="" width={Math.round(72 * OG_ART.lockupRatio)} height={72} />
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontFamily: "Display", fontSize: 104, fontWeight: 800, lineHeight: 0.96, letterSpacing: -1 }}>{t.home.headline}</div>
            <div style={{ fontSize: 28, lineHeight: 1.35, maxWidth: 780 }}>{t.home.subhead(ANGLES.length, CHECKLIST_KEYS.length)}</div>
          </div>
          <div style={{ display: "flex" }}>
            <div style={{ background: C.ink, color: C.yellow, padding: "14px 28px", borderRadius: 10, display: "flex", fontSize: 28, fontWeight: 600 }}>{t.home.cta(FREE_CREDITS)}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
