// Titles for common generic trouble codes (SAE J2012 / ISO 15031-6 wording, shortened). These are
// reference data shown beside the code, like a part name, so they stay English in both languages; the
// fix guidance is written in the reader's language. Codes not listed fall back to their system
// (dtcCategory), whose label is translated in lib/strings.ts.

const bank = (n: 1 | 2) => `bank ${n}`;

const titles: Record<string, string> = {
  P0010: "Camshaft position actuator A circuit (bank 1)",
  P0011: "Camshaft A timing over-advanced or performance (bank 1)",
  P0012: "Camshaft A timing over-retarded (bank 1)",
  P0013: "Camshaft position actuator B circuit (bank 1)",
  P0014: "Camshaft B timing over-advanced or performance (bank 1)",
  P0016: "Crankshaft and camshaft position correlation (bank 1, sensor A)",
  P0017: "Crankshaft and camshaft position correlation (bank 1, sensor B)",
  P0030: "Oxygen sensor heater control circuit (bank 1, sensor 1)",
  P0036: "Oxygen sensor heater control circuit (bank 1, sensor 2)",
  P0087: "Fuel rail or system pressure too low",
  P0088: "Fuel rail or system pressure too high",
  P0089: "Fuel pressure regulator performance",
  P0093: "Fuel system leak detected, large leak",
  P0100: "Mass air flow (MAF) sensor circuit",
  P0101: "Mass air flow (MAF) sensor range or performance",
  P0102: "Mass air flow (MAF) sensor circuit low",
  P0103: "Mass air flow (MAF) sensor circuit high",
  P0105: "Manifold pressure (MAP) sensor circuit",
  P0106: "Manifold pressure (MAP) sensor range or performance",
  P0107: "Manifold pressure (MAP) sensor circuit low",
  P0108: "Manifold pressure (MAP) sensor circuit high",
  P0110: "Intake air temperature sensor circuit",
  P0111: "Intake air temperature sensor range or performance",
  P0112: "Intake air temperature sensor circuit low",
  P0113: "Intake air temperature sensor circuit high",
  P0115: "Engine coolant temperature sensor circuit",
  P0116: "Engine coolant temperature sensor range or performance",
  P0117: "Engine coolant temperature sensor circuit low",
  P0118: "Engine coolant temperature sensor circuit high",
  P0120: "Throttle position sensor A circuit",
  P0121: "Throttle position sensor A range or performance",
  P0122: "Throttle position sensor A circuit low",
  P0123: "Throttle position sensor A circuit high",
  P0125: "Coolant too cold for closed-loop fuel control",
  P0128: "Coolant below thermostat temperature",
  P0170: "Fuel trim (bank 1)",
  P0171: "System too lean (bank 1)",
  P0172: "System too rich (bank 1)",
  P0174: "System too lean (bank 2)",
  P0175: "System too rich (bank 2)",
  P0180: "Fuel temperature sensor A circuit",
  P0190: "Fuel rail pressure sensor circuit",
  P0191: "Fuel rail pressure sensor range or performance",
  P0192: "Fuel rail pressure sensor circuit low",
  P0193: "Fuel rail pressure sensor circuit high",
  P0200: "Injector circuit open",
  P0217: "Engine coolant over temperature",
  P0219: "Engine overspeed",
  P0220: "Throttle position sensor B circuit",
  P0221: "Throttle position sensor B range or performance",
  P0222: "Throttle position sensor B circuit low",
  P0223: "Throttle position sensor B circuit high",
  P0234: "Turbocharger overboost",
  P0236: "Turbo boost sensor A range or performance",
  P0237: "Turbo boost sensor A circuit low",
  P0238: "Turbo boost sensor A circuit high",
  P0299: "Turbocharger underboost",
  P0300: "Random or multiple cylinder misfire detected",
  P0325: "Knock sensor 1 circuit (bank 1)",
  P0326: "Knock sensor 1 range or performance (bank 1)",
  P0327: "Knock sensor 1 circuit low (bank 1)",
  P0328: "Knock sensor 1 circuit high (bank 1)",
  P0335: "Crankshaft position sensor A circuit",
  P0336: "Crankshaft position sensor A range or performance",
  P0340: "Camshaft position sensor A circuit (bank 1)",
  P0341: "Camshaft position sensor A range or performance (bank 1)",
  P0380: "Glow plug circuit A",
  P0400: "Exhaust gas recirculation (EGR) flow",
  P0401: "EGR flow insufficient",
  P0402: "EGR flow excessive",
  P0403: "EGR control circuit",
  P0404: "EGR control circuit range or performance",
  P0405: "EGR sensor A circuit low",
  P0410: "Secondary air injection system",
  P0420: "Catalyst efficiency below threshold (bank 1)",
  P0421: "Warm-up catalyst efficiency below threshold (bank 1)",
  P0430: "Catalyst efficiency below threshold (bank 2)",
  P0440: "Evaporative emission (EVAP) system",
  P0441: "EVAP system incorrect purge flow",
  P0442: "EVAP system small leak",
  P0443: "EVAP purge control valve circuit",
  P0444: "EVAP purge valve circuit open",
  P0446: "EVAP vent control circuit",
  P0455: "EVAP system large leak",
  P0456: "EVAP system very small leak",
  P0457: "EVAP leak: fuel cap loose or off",
  P0461: "Fuel level sensor A range or performance",
  P0462: "Fuel level sensor A circuit low",
  P0463: "Fuel level sensor A circuit high",
  P0471: "Exhaust pressure sensor A range or performance",
  P0480: "Cooling fan 1 control circuit",
  P0500: "Vehicle speed sensor A",
  P0501: "Vehicle speed sensor A range or performance",
  P0505: "Idle air control system",
  P0506: "Idle speed lower than expected",
  P0507: "Idle speed higher than expected",
  P0520: "Engine oil pressure sensor or switch circuit",
  P0524: "Engine oil pressure too low",
  P0530: "A/C refrigerant pressure sensor A circuit",
  P0532: "A/C refrigerant pressure sensor A circuit low",
  P0562: "System voltage low",
  P0563: "System voltage high",
  P0571: "Brake switch A circuit",
  P0600: "Serial communication link",
  P0601: "Control module memory checksum error",
  P0602: "Control module programming error",
  P0603: "Control module keep-alive memory error",
  P0604: "Control module RAM error",
  P0606: "Control module processor",
  P0607: "Control module performance",
  P0615: "Starter relay circuit",
  P0620: "Alternator control circuit",
  P0627: "Fuel pump A control circuit open",
  P0641: "Sensor reference voltage A circuit open",
  P0650: "Check engine light (MIL) control circuit",
  P0670: "Glow plug module control circuit",
  P0700: "Transmission control system (MIL request)",
  P0705: "Transmission range sensor A circuit",
  P0715: "Transmission input speed sensor A circuit",
  P0720: "Transmission output speed sensor circuit",
  P0730: "Incorrect gear ratio",
  P0740: "Torque converter clutch solenoid circuit open",
  P0741: "Torque converter clutch stuck off or performance",
  P0750: "Shift solenoid A",
  P0755: "Shift solenoid B",
  P0850: "Park/neutral switch input circuit",
  P2002: "Diesel particulate filter efficiency below threshold (bank 1)",
  P2008: "Intake manifold runner control circuit open (bank 1)",
  P2096: "Post-catalyst fuel trim too lean (bank 1)",
  P2097: "Post-catalyst fuel trim too rich (bank 1)",
  P2101: "Throttle actuator motor circuit range or performance",
  P2135: "Throttle or pedal position sensor A/B voltage correlation",
  P2138: "Throttle or pedal position sensor D/E voltage correlation",
  P2187: "System too lean at idle (bank 1)",
  P2188: "System too rich at idle (bank 1)",
  P2195: "Oxygen sensor stuck lean (bank 1, sensor 1)",
  P2196: "Oxygen sensor stuck rich (bank 1, sensor 1)",
  P20EE: "SCR NOx catalyst efficiency below threshold (bank 1)",
  P2263: "Turbo boost system performance",
  P2279: "Intake air system leak",
  P2413: "EGR system performance",
  P242F: "Diesel particulate filter restriction, ash build-up",
  P2452: "Diesel particulate filter pressure sensor A circuit",
  P2453: "Diesel particulate filter pressure sensor A range or performance",
  P2463: "Diesel particulate filter restriction, soot build-up",
  U0001: "High-speed CAN communication bus",
  U0073: "Control module communication bus A off",
  U0100: "Lost communication with engine control module",
  U0101: "Lost communication with transmission control module",
  U0121: "Lost communication with ABS control module",
  U0140: "Lost communication with body control module",
  U0155: "Lost communication with instrument cluster",
};

// Oxygen sensor families repeat for each bank and sensor.
const o2 = [
  ["circuit", "Oxygen sensor circuit"],
  ["low", "Oxygen sensor circuit low voltage"],
  ["high", "Oxygen sensor circuit high voltage"],
  ["slow", "Oxygen sensor slow response"],
  ["none", "Oxygen sensor no activity"],
  ["heater", "Oxygen sensor heater circuit"],
] as const;
for (const [start, b] of [
  [130, 1],
  [150, 2],
] as const) {
  for (let sensor = 1; sensor <= 2; sensor++) {
    o2.forEach(([, text], i) => {
      const code = `P0${start + (sensor - 1) * 6 + i}`;
      titles[code] = `${text} (${bank(b)}, sensor ${sensor})`;
    });
  }
}
for (let cyl = 1; cyl <= 8; cyl++) {
  titles[`P020${cyl}`] = `Injector circuit open, cylinder ${cyl}`;
  titles[`P030${cyl}`] = `Cylinder ${cyl} misfire detected`;
  titles[`P035${cyl}`] = `Ignition coil ${String.fromCharCode(64 + cyl)} circuit`;
}

export function dtcTitle(code: string): string | null {
  return titles[code.toUpperCase()] ?? null;
}

export type DtcCategory = "fuel_air" | "ignition" | "emissions" | "speed_idle" | "computer" | "transmission" | "hybrid" | "manufacturer" | "chassis" | "body" | "network";

/** The system a code belongs to, from its letter and first two digits. */
export function dtcCategory(code: string): DtcCategory {
  const c = code.toUpperCase();
  if (c[0] === "C") return "chassis";
  if (c[0] === "B") return "body";
  if (c[0] === "U") return "network";
  // P1xxx and P3xxx are mostly manufacturer-specific.
  if (c[1] === "1" || c[1] === "3") return "manufacturer";
  const system = c[2];
  if ("012".includes(system)) return "fuel_air";
  if (system === "3") return "ignition";
  if (system === "4") return "emissions";
  if (system === "5") return "speed_idle";
  if (system === "6") return "computer";
  if ("789".includes(system)) return "transmission";
  return "hybrid";
}

/** Codes that mean "stop driving soon": misfires can overheat the catalyst; overheating and oil pressure can wreck the engine. */
export function isUrgentCode(code: string) {
  return /^P030\d$/.test(code) || ["P0217", "P0524", "P0219"].includes(code);
}

/** Every code with a title, for tests. */
export const titledCodes = () => Object.keys(titles);
