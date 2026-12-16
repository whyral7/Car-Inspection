import { describe, expect, it } from "vitest";
import { QR_QUIET_ZONE, qrPath } from "./qr";

describe("qrPath", () => {
  const url = "https://treadmark.in/r/k3v9x2m7q1";

  it("leaves the quiet zone around the code", () => {
    const { size, d } = qrPath(url);
    // A version 3 code (29 modules) holds a link this long at level M.
    expect(size).toBe(29 + 2 * QR_QUIET_ZONE);
    expect(d.startsWith(`M${QR_QUIET_ZONE} ${QR_QUIET_ZONE}h7v1h-7z`)).toBe(true);
  });

  it("draws the three finder squares", () => {
    const { size, d } = qrPath(url);
    const far = size - QR_QUIET_ZONE - 7;
    // Top edge of the top-left and top-right squares, and of the bottom-left square.
    expect(d).toContain(`M${QR_QUIET_ZONE} ${QR_QUIET_ZONE}h7v1h-7z`);
    expect(d).toContain(`M${far} ${QR_QUIET_ZONE}h7v1h-7z`);
    expect(d).toContain(`M${QR_QUIET_ZONE} ${far}h7v1h-7z`);
  });

  it("is the same for the same link", () => {
    expect(qrPath(url)).toEqual(qrPath(url));
    expect(qrPath(url).d).not.toBe(qrPath(`${url}x`).d);
  });
});
