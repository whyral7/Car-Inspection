import "server-only";
// Imported as PdfPicture: react-pdf images have no alt text, and the lint rule for <Image> expects one.
import { Circle, Document, Font, G, Image as PdfPicture, Link, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { APP_NAME } from "@/lib/config";
import { formatPhone } from "@/lib/report/share";
import { scoreBars } from "@/lib/score";
import { en as t } from "@/lib/strings";
import { MARK, WORD } from "@/lib/brand/artwork";
import { FONT_FILES } from "./brand-assets";
import { qrPath } from "./qr";
import { C, RESULT_COLORS, SEVERITY_COLORS, VERDICT_COLORS, type Verdict } from "./colors";
import { dealerPlace, redFlags, type DetailRow, type ReportCheckItem, type ReportView } from "./view";

const DISPLAY = "Display";
const SEGMENTS = [1, 2, 3, 4, 5];

// The same layout as the public page, on white A4: header, car and score, photos, damage notes, checklist,
// documents, disclaimer, then a QR code to the live report. Ink on white with hairlines, so it
// prints well in black and white too; the logo and the photos are the only colour besides the ratings.
Font.register({
  family: "Text",
  fonts: [
    { src: FONT_FILES.text, fontWeight: 400 },
    { src: FONT_FILES.strong, fontWeight: 600 },
  ],
});
Font.register({ family: DISPLAY, src: FONT_FILES.display });
// Don't split words like "Odometer" across lines.
Font.registerHyphenationCallback((word) => [word]);

export type PdfImage = { data: Buffer; format: "jpg" | "png" };

type Props = {
  view: ReportView;
  reportUrl: string;
  logo: PdfImage | null;
  /** Photo bytes by angle key. Photos without bytes are left out. */
  images: ReadonlyMap<string, PdfImage>;
};

const s = StyleSheet.create({
  // Don't set lineHeight on the page (or a wrapper): react-pdf then drops the fixed footer or spaces rows out.
  page: { paddingTop: 32, paddingBottom: 52, paddingHorizontal: 32, fontFamily: "Text", fontSize: 9.5, color: C.ink, backgroundColor: C.white },
  footer: { position: "absolute", bottom: 20, left: 32, right: 32, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: C.muted },
  header: { flexDirection: "row", alignItems: "center", gap: 18, paddingBottom: 12, borderBottomWidth: 0.75, borderBottomColor: C.border },
  logo: { width: 40, height: 40, objectFit: "contain", borderRadius: 6 },
  lockup: { width: 20 * ((WORD.x + WORD.width) / 100), height: 20 },
  dealerName: { fontSize: 13, fontWeight: 600 },
  muted: { color: C.muted },
  small: { fontSize: 8 },
  reportTag: { fontSize: 8, color: C.muted },
  hero: { flexDirection: "row", gap: 24, marginTop: 18 },
  plate: { alignSelf: "flex-start", borderWidth: 0.75, borderColor: C.muted, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2, fontWeight: 600, fontSize: 10.5, letterSpacing: 0.8, marginTop: 8 },
  carTitle: { fontFamily: DISPLAY, fontSize: 27, lineHeight: 1.08, letterSpacing: -0.9 },
  details: { flexDirection: "row", flexWrap: "wrap", marginTop: 10 },
  detail: { width: "50%", flexDirection: "row", paddingVertical: 3, paddingRight: 10, borderBottomWidth: 0.5, borderBottomColor: C.border },
  detailLabel: { flex: 1, color: C.muted },
  detailValue: { fontWeight: 600, textAlign: "right" },
  scoreBox: { width: 158, alignSelf: "flex-start", backgroundColor: C.page, borderRadius: 8, padding: 14 },
  scoreRow: { flexDirection: "row", alignItems: "flex-end" },
  scoreValue: { fontFamily: DISPLAY, fontSize: 56, lineHeight: 1, letterSpacing: -1.8 },
  scoreOutOf: { fontSize: 13, color: C.muted, marginBottom: 4, marginLeft: 5 },
  segments: { flexDirection: "row", gap: 3, marginTop: 13, marginBottom: 10 },
  segment: { flex: 1, height: 2.25, borderRadius: 1.1 },
  grade: { fontFamily: DISPLAY, fontSize: 15, letterSpacing: -0.3, marginBottom: 2 },
  section: { marginTop: 22 },
  sectionTitle: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 6, paddingBottom: 5, borderBottomWidth: 0.75, borderBottomColor: C.border },
  sectionName: { fontFamily: DISPLAY, fontSize: 16, letterSpacing: -0.4 },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  photoCell: { width: 172 },
  photo: { width: 172, height: 129, objectFit: "cover", borderRadius: 4, backgroundColor: C.sunken },
  photoLabel: { fontSize: 7.5, color: C.muted, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 3.25, borderBottomWidth: 0.5, borderBottomColor: C.border },
  chip: { flexDirection: "row", alignItems: "center", gap: 3, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 2, width: 68 },
  chipText: { fontSize: 7.5, fontWeight: 600 },
  groupTitle: { fontWeight: 600, marginTop: 10, marginBottom: 1 },
  disclaimer: { marginTop: 14, padding: 8, borderRadius: 6, backgroundColor: C.page, fontWeight: 600, textAlign: "center" },
  signoff: { marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  // 64pt (23 mm) with the quiet zone, the seal's old slot, so the sign-off is no taller. Scans in black and white too.
  qr: { width: 64, height: 64 },
  flag: { flexDirection: "row", gap: 8, padding: 8, borderRadius: 6, backgroundColor: VERDICT_COLORS.fail.bg, marginTop: 4 },
});

/** Verdict glyph (tick, triangle alert, cross in circle): every verdict carries a word and a glyph, never colour alone. */
function Glyph({ kind, color }: { kind: Verdict; color: string }) {
  if (kind === "na") return null;
  return (
    <Svg width={8} height={8} viewBox="0 0 24 24">
      {kind === "pass" ? <Path d="M4.5 12.5l4.5 4.5L19.5 7" stroke={color} strokeWidth={3} fill="none" strokeLinecap="square" /> : null}
      {kind === "attention" ? <Path d="M12 3.5L21.5 20H2.5z M12 10v4.5 M12 17v.5" stroke={color} strokeWidth={2.6} fill="none" /> : null}
      {kind === "fail" ? (
        <>
          <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2.6} fill="none" />
          <Path d="M9 9l6 6M15 9l-6 6" stroke={color} strokeWidth={2.6} strokeLinecap="square" />
        </>
      ) : null}
    </Svg>
  );
}

function VerdictChip({ chip, label }: { chip: { fg: string; bg: string; glyph: Verdict }; label: string }) {
  return (
    <View style={[s.chip, { backgroundColor: chip.bg }]}>
      <Glyph kind={chip.glyph} color={chip.fg} />
      <Text style={[s.chipText, { color: chip.fg }]}>{label}</Text>
    </View>
  );
}

function Lockup() {
  return (
    <Svg style={s.lockup} viewBox={`0 0 ${WORD.x + WORD.width} 100`}>
      {MARK.tracks.map((d, i) => (
        <Path key={d} d={d} fill={C.art[i]} />
      ))}
      <G transform={`translate(${WORD.x}, ${WORD.baseline})`}>
        <Path d={WORD.d} fill={C.ink} />
      </G>
    </Svg>
  );
}

/** The live report's link as a QR code, so a printout leads back to the report as published. */
function QrCode({ url }: { url: string }) {
  const { size, d } = qrPath(url);
  return (
    <Svg style={s.qr} viewBox={`0 0 ${size} ${size}`}>
      <Path d={d} fill={C.ink} />
    </Svg>
  );
}

/** `ahead`: points of content that must fit under the heading, or it moves to the next page with it. */
function SectionTitle({ title, aside, ahead = 60 }: { title: string; aside?: string; ahead?: number }) {
  return (
    <View style={s.sectionTitle} minPresenceAhead={ahead}>
      <Text style={s.sectionName}>{title}</Text>
      {aside ? <Text style={[s.small, s.muted]}>{aside}</Text> : null}
    </View>
  );
}

function Details({ rows }: { rows: DetailRow[] }) {
  return (
    <View style={s.details}>
      {rows.map((row) => (
        <View key={row.label} style={s.detail}>
          <Text style={s.detailLabel}>{row.label}</Text>
          <Text style={[s.detailValue, row.warn ? { color: SEVERITY_COLORS.major.fg } : {}]}>{row.value}</Text>
        </View>
      ))}
    </View>
  );
}

function CheckRow({ item }: { item: ReportCheckItem }) {
  return (
    <View style={s.row} wrap={false}>
      <VerdictChip chip={RESULT_COLORS[item.result]} label={item.resultLabel} />
      <View style={{ flex: 1 }}>
        <Text>{item.label}</Text>
        {item.note ? <Text style={[s.small, s.muted]}>{item.note}</Text> : null}
      </View>
    </View>
  );
}

export function ReportPdf({ view, reportUrl, logo, images }: Props) {
  const filled = scoreBars(view.score);
  const phone = formatPhone(view.dealer.phone);
  const place = dealerPlace(view.dealer);
  const photos = view.photos?.filter((p) => images.has(p.key)) ?? null;
  const flags = redFlags(view);
  const redCount = flags.filter((f) => f.tone === "fail").length;

  return (
    <Document
      title={`${view.car.regNumber} ${t.publicReport.heading}`}
      author={view.dealer.name}
      subject={`${view.car.title} ${t.publicReport.heading}`}
      creator={APP_NAME}
      producer={APP_NAME}
    >
      <Page size="A4" style={s.page}>
        <View style={s.footer} fixed>
          <Text>{t.disclaimer}</Text>
          <Text render={({ pageNumber, totalPages }) => t.publicReport.pdfPage(pageNumber, totalPages)} />
        </View>

        <View style={s.header}>
          {logo ? <PdfPicture src={logo} style={s.logo} /> : <Lockup />}
          <View style={{ flex: 1 }}>
            <Text style={s.dealerName}>{view.dealer.name}</Text>
            {place ? <Text style={[s.small, s.muted]}>{place}</Text> : null}
            {phone ? <Text style={s.small}>{phone}</Text> : null}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.reportTag}>{t.publicReport.heading}</Text>
            {/* Report ID and time, top right. */}
            {view.code ? <Text style={[s.small, s.muted]}>{t.publicReport.reportId(view.code)}</Text> : null}
            {view.publishedStamp ? (
              <Text style={[s.small, s.muted]}>{[view.publishedStamp, view.dealer.city].filter(Boolean).join(" · ")}</Text>
            ) : null}
          </View>
        </View>

        <View style={s.hero}>
          <View style={{ flex: 1 }}>
            <Text style={s.carTitle}>{view.car.title}</Text>
            <Text style={s.plate}>{view.car.regNumber}</Text>
            <Details rows={view.car.details} />
          </View>
          <View style={s.scoreBox}>
            <View style={s.scoreRow}>
              <Text style={s.scoreValue}>{view.scoreText}</Text>
              <Text style={s.scoreOutOf}>{t.publicReport.outOf}</Text>
            </View>
            <View style={s.segments}>
              {SEGMENTS.map((n) => (
                <View key={n} style={[s.segment, { backgroundColor: n <= filled ? C.ink : C.border }]} />
              ))}
            </View>
            <Text style={s.grade}>{t.publicReport.bands[view.band]}</Text>
            <Text style={[s.small, s.muted]}>{t.publicReport.flagsSub(redCount, flags.length - redCount)}</Text>
          </View>
        </View>

        {flags.length > 0 ? (
          <View style={s.section} wrap={false}>
            <Text style={s.reportTag}>{t.publicReport.flagsTitle(flags.length)}</Text>
            {flags.map((flag) => (
              // Red for a fail or major damage, amber for "check before you buy"; the fact, then what to do.
              <View key={flag.key} style={[s.flag, { backgroundColor: VERDICT_COLORS[flag.tone].bg }]}>
                <Glyph kind={flag.tone} color={VERDICT_COLORS[flag.tone].fg} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 600 }}>{flag.title}</Text>
                  <Text style={{ color: C.muted }}>{flag.body ?? (flag.rated ? t.publicReport.flagRated(flag.rated) : "")}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Proof before promise: the damage notes come before the price and the photo pages. */}
        {view.findings ? (
          <View style={s.section}>
            <SectionTitle title={t.publicReport.findings} aside={t.publicReport.findingCount(view.findings.length)} />
            {view.findings.length === 0 ? <Text style={s.muted}>{t.publicReport.noFindings}</Text> : null}
            {view.findings.map((f, i) => {
              return (
                <View key={i} style={s.row} wrap={false}>
                  <VerdictChip chip={SEVERITY_COLORS[f.severity]} label={f.severityLabel} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: 600 }}>
                      {f.typeLabel}
                      {f.location ? <Text style={{ fontWeight: 400 }}>{` · ${f.location}`}</Text> : null}
                    </Text>
                    {f.note ? <Text style={s.muted}>{f.note}</Text> : null}
                    {f.photoLabel ? <Text style={[s.small, s.muted]}>{t.publicReport.seenIn(f.photoLabel)}</Text> : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {view.scan ? (
          <View style={s.section}>
            <View wrap={false}>
              <SectionTitle title={t.publicReport.scan.title} aside={view.scan.scannedOn} />
              <View style={[s.row, { borderBottomWidth: 0 }]}>
                <VerdictChip
                  chip={{ ...VERDICT_COLORS[view.scan.verdict], glyph: view.scan.verdict }}
                  label={t.checklist.results[view.scan.verdict === "pass" ? "ok" : view.scan.verdict]}
                />
                <Text style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 600 }}>{view.scan.headline}</Text>
                  {`. ${view.scan.light}.${view.scan.cleared ? ` ${view.scan.cleared.title}. ${view.scan.cleared.body}` : ""}`}
                </Text>
              </View>
              {view.scan.rows.length > 0 ? <Details rows={view.scan.rows} /> : null}
            </View>
            {view.scan.codes.map((c) => (
              <View key={c.code} style={s.row} wrap={false}>
                <Text style={{ fontWeight: 600, width: 44 }}>{c.code}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text>{c.title}</Text>
                  <Text style={[s.small, s.muted]}>{c.means}</Text>
                  <Text style={s.small}>{`${t.obd.askSeller}: ${c.ask}`}</Text>
                </View>
                <Text style={s.muted}>{c.statusLabel}</Text>
              </View>
            ))}
            <Text style={[s.small, s.muted, { marginTop: 4 }]}>{t.publicReport.scan.note}</Text>
          </View>
        ) : null}

        {view.price ? (
          <View style={s.section}>
            {/* The range, how it was reached and its caveat stay together. */}
            <View wrap={false}>
              <SectionTitle title={t.publicReport.price} />
              <Text style={{ fontFamily: DISPLAY, fontSize: 22, letterSpacing: -0.6 }}>{view.price.rangeText}</Text>
              <Text style={[s.small, { color: C.muted, marginTop: 3 }]}>
                {view.price.adjusted
                  ? t.publicReport.priceAdjusted(view.price.marketRangeText, view.price.adjustmentText, view.scoreText)
                  : t.publicReport.priceUnadjusted(view.price.marketRangeText)}
              </Text>
              {view.price.summary ? <Text style={[s.small, { marginTop: 4 }]}>{view.price.summary}</Text> : null}
              <Text style={[s.small, s.muted, { marginTop: 4 }]}>{t.publicReport.priceDisclaimer}</Text>
            </View>
            {/* The listings stay in one piece: on this page if they fit, otherwise together on the next. */}
            <View wrap={false}>
              <Text style={[s.small, s.muted, { marginTop: 6 }]}>{t.publicReport.priceBasedOn(view.price.comparables.length, view.price.searchedOn)}</Text>
              {view.price.comparables.map((c) => (
                <View key={c.url} style={[s.row, { paddingVertical: 3 }]} wrap={false}>
                  <Link src={c.url} style={[s.small, { flex: 1, color: C.ink }]}>
                    {c.title}
                    {` (${[c.host, c.detail].filter(Boolean).join(" · ")})`}
                  </Link>
                  {c.priceText ? <Text style={[s.small, { fontWeight: 600 }]}>{c.priceText}</Text> : null}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {photos && photos.length > 0 ? (
          <View style={s.section}>
            <SectionTitle title={t.publicReport.photos} aside={t.publicReport.photoCount(photos.length)} ahead={150} />
            <View style={s.photoGrid}>
              {photos.map((p) => (
                <View key={p.key} style={s.photoCell} wrap={false}>
                  <PdfPicture src={images.get(p.key)!} style={s.photo} />
                  <Text style={s.photoLabel}>{p.label}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {view.checklist ? (
          <View style={s.section}>
            <SectionTitle
              title={t.publicReport.checklist}
              aside={t.publicReport.checklistSummary(view.checklist.counts.ok, view.checklist.counts.attention, view.checklist.counts.fail)}
            />
            {view.checklist.groups.map((g) => (
              <View key={g.key}>
                {/* A group's heading never sits alone at the foot of a page: it travels with its first row. */}
                <View wrap={false}>
                  <Text style={s.groupTitle}>{g.label}</Text>
                  {g.items.slice(0, 1).map((item) => (
                    <CheckRow key={item.key} item={item} />
                  ))}
                </View>
                {g.items.slice(1).map((item) => (
                  <CheckRow key={item.key} item={item} />
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {view.documents ? (
          <View style={s.section}>
            <SectionTitle title={t.publicReport.documents} />
            <Details rows={view.documents.rows} />
            {view.documents.items.map((item) => (
              <CheckRow key={item.key} item={item} />
            ))}
          </View>
        ) : null}

        <Text style={s.disclaimer} wrap={false}>
          {t.disclaimer}
        </Text>
        <View style={s.signoff} wrap={false}>
          <View style={{ flex: 1 }}>
            <Text style={[s.small, s.muted]}>{t.publicReport.inspectedBy}</Text>
            <Text style={{ fontWeight: 600 }}>{view.dealer.name}</Text>
            <Text style={[s.small, s.muted, { marginTop: 4 }]}>
              {`${t.publicReport.verifyAt} `}
              <Link src={reportUrl} style={{ color: C.ink, fontWeight: 600 }}>
                {reportUrl.replace(/^https?:\/\//, "")}
              </Link>
              {` ${t.publicReport.pdfScan}`}
            </Text>
          </View>
          {/* No seal: reports are run by the person sharing them, not issued by Treadmark. */}
          <QrCode url={reportUrl} />
        </View>
      </Page>
    </Document>
  );
}
