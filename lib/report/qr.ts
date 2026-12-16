import qrcode from "qrcode-generator";

/** Modules of light border the QR standard asks for around the code, so a scanner can find it. */
export const QR_QUIET_ZONE = 4;

/**
 * A QR code for `text` as one SVG path in module units (one dark module = a 1 x 1 square), for the
 * printed report. Vector, so it stays sharp in print. `size` is the side in modules, quiet zone included:
 * use it as the viewBox. Error correction M survives a fold or a smudge on a printout.
 */
export function qrPath(text: string): { size: number; d: string } {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const count = qr.getModuleCount();
  const parts: string[] = [];
  for (let row = 0; row < count; row++) {
    // One rectangle per run of dark modules in a row keeps the path short.
    let col = 0;
    while (col < count) {
      if (!qr.isDark(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < count && qr.isDark(row, col)) col++;
      parts.push(`M${start + QR_QUIET_ZONE} ${row + QR_QUIET_ZONE}h${col - start}v1h-${col - start}z`);
    }
  }
  return { size: count + 2 * QR_QUIET_ZONE, d: parts.join("") };
}
