import { describe, expect, it } from "vitest";
import { DemoCar, DemoTransport, DEMO_START } from "./demo";
import { collectDtcs, decodeDtc, decodeReadiness, parseDtcMessage } from "./dtc";
import { dtcCategory, dtcTitle, isUrgentCode } from "./dtc-codes";
import { cleanLines, Elm327, ElmError, parseMessages } from "./elm327";
import { decodeReading, supportedFromBitmap } from "./pids";
import { clearCodes, parseVin, runScan, scanResultSchema, summarise } from "./scan";

const bytes = (hex: string) => Uint8Array.from(hex.match(/../g)!.map((h) => parseInt(h, 16)));

describe("decodeDtc", () => {
  it("decodes the letter, digits and hex tail", () => {
    expect(decodeDtc(0x01, 0x33)).toBe("P0133");
    expect(decodeDtc(0x03, 0x01)).toBe("P0301");
    expect(decodeDtc(0x41, 0x23)).toBe("C0123");
    expect(decodeDtc(0x81, 0x00)).toBe("B0100");
    expect(decodeDtc(0xc1, 0x00)).toBe("U0100");
    expect(decodeDtc(0x24, 0x2f)).toBe("P242F");
    expect(decodeDtc(0x00, 0x00)).toBeNull();
  });
});

describe("parseDtcMessage", () => {
  it("reads the CAN count byte", () => {
    expect(parseDtcMessage(bytes("4302030201710000"), true)).toEqual(["P0302", "P0171"]);
    expect(parseDtcMessage(bytes("4300"), true)).toEqual([]);
  });

  it("reads padded ISO lines", () => {
    expect(parseDtcMessage(bytes("43030201710000"), false)).toEqual(["P0302", "P0171"]);
  });

  it("merges ECUs without repeats", () => {
    const codes = collectDtcs([bytes("430103020000"), bytes("4301030200")], true, "stored");
    expect(codes).toEqual([{ code: "P0302", status: "stored" }]);
  });
});

describe("parseMessages", () => {
  it("joins a multi-frame CAN reply and cuts it to length", () => {
    const lines = ["014", "0:49020154 4D44", "1:454D3043415230", "2:30303030303031"];
    const [m] = parseMessages(lines);
    expect(m.length).toBe(20);
    expect(parseVin([m], true)).toBe("TMDEM0CAR00000001");
  });

  it("keeps one message per single-frame line", () => {
    expect(parseMessages(["410C0C30", "410C0C40"]).length).toBe(2);
  });

  it("drops echo and chatter", () => {
    expect(cleanLines("010C\rSEARCHING...\r410C0C30\r\r", "010C")).toEqual(["410C0C30"]);
  });
});

describe("pids", () => {
  it("decodes common readings", () => {
    expect(decodeReading(bytes("410C0C30"))).toEqual({ key: "rpm", value: 780 });
    expect(decodeReading(bytes("410582"))).toEqual({ key: "coolant_temp", value: 90 });
    expect(decodeReading(bytes("41068C"))).toEqual({ key: "stft_b1", value: 9.4 });
    expect(decodeReading(bytes("4142371C"))).toEqual({ key: "module_voltage", value: 14.1 });
    // Mode 02 (freeze frame) has a frame number before the data.
    expect(decodeReading(bytes("420D002E"))).toEqual({ key: "speed", value: 46 });
  });

  it("reads the supported-PID bitmap", () => {
    expect(supportedFromBitmap(0, bytes("BE1FA813"))).toEqual([1, 3, 4, 5, 6, 7, 12, 13, 14, 15, 16, 17, 19, 21, 28, 31, 32]);
  });
});

describe("decodeReadiness", () => {
  it("reads the light, the count and each monitor", () => {
    const r = decodeReadiness(bytes("410182076504"))!;
    expect(r.milOn).toBe(true);
    expect(r.dtcCount).toBe(2);
    expect(r.ignition).toBe("spark");
    const status = Object.fromEntries(r.monitors.map((m) => [m.key, m.status]));
    expect(status.misfire).toBe("complete");
    expect(status.catalyst).toBe("complete");
    expect(status.evap).toBe("incomplete");
    expect(status.secondary_air).toBe("unsupported");
  });

  it("uses the diesel monitor list for compression ignition", () => {
    const r = decodeReadiness(bytes("410100" + "0F" + "C9" + "40"))!;
    expect(r.ignition).toBe("compression");
    expect(r.monitors.map((m) => m.key)).toContain("pm_filter");
    expect(r.monitors.find((m) => m.key === "pm_filter")!.status).toBe("incomplete");
  });
});

describe("dtc titles", () => {
  it("knows common codes, including the generated families", () => {
    expect(dtcTitle("P0420")).toMatch(/Catalyst/);
    expect(dtcTitle("P0141")).toBe("Oxygen sensor heater circuit (bank 1, sensor 2)");
    expect(dtcTitle("P0155")).toBe("Oxygen sensor heater circuit (bank 2, sensor 1)");
    expect(dtcTitle("P0304")).toBe("Cylinder 4 misfire detected");
    expect(dtcTitle("P1234")).toBeNull();
  });

  it("places any code in a system", () => {
    expect(dtcCategory("P0301")).toBe("ignition");
    expect(dtcCategory("P0171")).toBe("fuel_air");
    expect(dtcCategory("P0420")).toBe("emissions");
    expect(dtcCategory("P0700")).toBe("transmission");
    expect(dtcCategory("P1234")).toBe("manufacturer");
    expect(dtcCategory("U0100")).toBe("network");
  });

  it("flags codes that mean stop driving", () => {
    expect(isUrgentCode("P0302")).toBe(true);
    expect(isUrgentCode("P0300")).toBe(true);
    expect(isUrgentCode("P0420")).toBe(false);
  });
});

for (const protocol of ["can", "iso"] as const) {
  describe(`full scan of the demo car (${protocol})`, () => {
    it("reads codes, readiness, freeze frame, VIN and live values", async () => {
      const elm = new Elm327(new DemoTransport(new DemoCar(), { protocol }));
      const info = await elm.init();
      expect(info.isCan).toBe(protocol === "can");

      const steps: string[] = [];
      const scan = await runScan(elm, (p) => steps.push(p.step));
      expect(scanResultSchema.safeParse(scan).success).toBe(true);
      expect(steps).toEqual(expect.arrayContaining(["connect", "codes", "readiness", "freeze", "live"]));

      expect(scan.vin).toBe(DEMO_START.vin);
      const byStatus = (s: string) => scan.codes.filter((c) => c.status === s).map((c) => c.code);
      expect(byStatus("stored")).toEqual(DEMO_START.stored);
      expect(byStatus("pending")).toEqual(DEMO_START.pending);
      // ISO 9141 cars predate permanent codes.
      expect(byStatus("permanent")).toEqual(protocol === "can" ? DEMO_START.permanent : []);

      expect(scan.readiness?.milOn).toBe(true);
      expect(scan.freezeFrame?.code).toBe("P0302");
      expect(scan.freezeFrame?.readings.find((r) => r.key === "rpm")?.value).toBe(2350);
      expect(scan.snapshot.find((r) => r.key === "rpm")?.value).toBeGreaterThan(600);
      expect(scan.batteryVoltage).toBe(12.4);
      expect(summarise(scan).recentlyCleared).toBe(false);
    });

    it("clears codes, after which readiness shows the clear", async () => {
      const elm = new Elm327(new DemoTransport(new DemoCar(), { protocol }));
      await elm.init();
      expect(await clearCodes(elm)).toBe(true);
      const scan = await runScan(elm);
      expect(scan.codes.filter((c) => c.status !== "permanent")).toEqual([]);
      expect(scan.readiness?.milOn).toBe(false);
      expect(scan.freezeFrame).toBeNull();
      const s = summarise(scan);
      expect(s.recentlyCleared).toBe(true);
      expect(s.incompleteMonitors).toBeGreaterThan(0);
    });
  });
}

describe("adapter errors", () => {
  it("says the car isn't answering when the ignition is off", async () => {
    const elm = new Elm327(new DemoTransport(new DemoCar(), { ignitionOff: true }));
    await expect(elm.init()).rejects.toMatchObject({ reason: "no_car" });
  });

  it("fails the pending command when the link drops", async () => {
    const transport = new DemoTransport();
    const elm = new Elm327(transport);
    await elm.init();
    // Swallow the reply so the command is still waiting when the link drops.
    transport.onData(() => {});
    const pending = elm.send("010C");
    transport.drop();
    await expect(pending).rejects.toBeInstanceOf(ElmError);
    await expect(elm.send("010C")).rejects.toMatchObject({ reason: "lost" });
  });
});
