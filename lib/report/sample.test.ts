import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ANGLE_KEYS, guidePhoto } from "@/lib/photos/angles";
import { en } from "@/lib/strings";
import { hi } from "@/lib/strings.hi";
import { samplePhoto, sampleReportView, sampleThumb } from "./sample";

describe("sample report", () => {
  it("matches the numbers promised on the landing page", () => {
    const view = sampleReportView();
    expect(view.scoreText).toBe("7.1");
    expect(view.findings).toHaveLength(3);
    expect(view.scan?.codes.map((c) => c.code)).toEqual(["P0444", "P0420"]);
    expect(view.photos).toHaveLength(20);
    expect(view.car.regNumber).toBe("DL2CAX••••");
  });

  it("is the same car, score and grade as the card on the landing page", () => {
    for (const t of [en, hi]) {
      const view = sampleReportView(t);
      expect([t.home.preview.car, t.home.preview.score, t.home.preview.grade]).toEqual([view.car.title, view.scoreText, t.publicReport.bands[view.band]]);
    }
  });

  it("has a photo file for every angle", () => {
    for (const key of ANGLE_KEYS) for (const file of [samplePhoto(key), sampleThumb(key), guidePhoto(key)]) expect(existsSync(`public${file}`), file).toBe(true);
  });
});
