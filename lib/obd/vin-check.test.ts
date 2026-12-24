import { describe, expect, it } from "vitest";
import { rcChassisNumber, vinMismatch } from "./vin-check";

const VIN = "MA3EXAMP1E0012345";
const rc = (chassis: unknown, key = "vehicle_chasi_number") => ({ source: "surepass", [key]: chassis });

describe("vinMismatch", () => {
  it("accepts the same number, however it is written", () => {
    expect(vinMismatch(VIN, rc(VIN))).toBe(false);
    expect(vinMismatch(VIN, rc("ma3examp1e 0012345"))).toBe(false);
    expect(vinMismatch(VIN, rc("MA3EXAMPIEOO12345", "chassis_no"))).toBe(false);
  });

  it("flags another car", () => {
    expect(vinMismatch(VIN, rc("MA3EXAMP1E0099999"))).toBe(true);
    expect(vinMismatch(VIN, rc("TMBEXAMP1E0012345", "chassisNumber"))).toBe(true);
  });

  it("compares only what a masked number shows", () => {
    expect(vinMismatch(VIN, rc("MA3EXXXXXXXX12345"))).toBe(false);
    expect(vinMismatch(VIN, rc("MA3E********12345"))).toBe(false);
    expect(vinMismatch(VIN, rc("MA3E********99999"))).toBe(true);
    expect(vinMismatch(VIN, rc("*************9999"))).toBe(false);
  });

  it("stays quiet when it can't tell", () => {
    expect(vinMismatch(null, rc(VIN))).toBe(false);
    expect(vinMismatch(VIN, rc("12345"))).toBe(false);
    expect(vinMismatch(VIN, rc(""))).toBe(false);
    expect(vinMismatch(VIN, null)).toBe(false);
    expect(vinMismatch(VIN, { source: "mock", chassis_number: "TMBEXAMP1E0012345" })).toBe(false);
  });

  it("reads no chassis number from other fields", () => {
    expect(rcChassisNumber({ source: "surepass", vehicle_engine_number: "ABC", purchase_date: "2017" })).toBeNull();
  });
});
