// Which plain-word explanation (`t.obd.codeHelp`) fits a trouble code. Codes for the same part share one:
// what it means for the car and what a buyer should ask. A code we have no closer match for gets the
// explanation of its system (dtcCategory), so every code has one.
import type { Strings } from "@/lib/strings";
import { dtcCategory } from "./dtc-codes";

export type CodeHelpKey = keyof Strings["obd"]["codeHelp"];

const families: [CodeHelpKey, RegExp][] = [
  ["cam_timing", /^P001[0-7]$/],
  ["o2_sensor", /^P(003[0-9]|01[3-6]\d|219[56])$/],
  ["fuel_leak", /^P0093$/],
  ["fuel_pressure", /^P(008[7-9]|019[0-4]|0627)$/],
  ["air_sensor", /^P010\d$/],
  ["temp_sensor", /^P(011\d|018[0-4])$/],
  ["thermostat", /^P012[58]$/],
  ["throttle", /^P(012[0-4]|022[0-3]|2101|2135|2138)$/],
  ["lean", /^P(0171|0174|2187|2279)$/],
  ["rich", /^P(0172|0175|2188)$/],
  ["mixture", /^P(0170|0173|2096|2097)$/],
  ["injector", /^P020\d$/],
  ["overheat", /^P0217$/],
  ["overspeed", /^P0219$/],
  ["turbo", /^P(0234|023[6-8]|0299|2263)$/],
  ["misfire", /^P030\d$/],
  ["knock", /^P032[5-9]$/],
  ["position_sensor", /^P03(3[5-9]|4[0-4])$/],
  ["ignition_coil", /^P035\d$/],
  ["glow_plug", /^P(0380|0670)$/],
  ["egr", /^P(040\d|2413)$/],
  ["secondary_air", /^P041[0-4]$/],
  ["catalyst", /^P04(2[0-4]|3[0-4])$/],
  ["evap_leak", /^P04(40|42|55|56)$/],
  ["fuel_cap", /^P0457$/],
  ["evap_valve", /^P044[13-9]$/],
  ["fuel_gauge", /^P046[0-4]$/],
  ["exhaust_pressure", /^P047[0-4]$/],
  ["cooling_fan", /^P048[0-2]$/],
  ["speed_sensor", /^P050[0-3]$/],
  ["idle", /^P050[5-7]$/],
  ["oil_low", /^P0524$/],
  ["oil_sensor", /^P052[0-3]$/],
  ["ac_pressure", /^P053[0-3]$/],
  ["charging", /^P(056[0-3]|0620)$/],
  ["brake_switch", /^P0571$/],
  ["starter", /^P0615$/],
  ["warning_light", /^P0650$/],
  ["engine_computer", /^P(060[0-7]|0641)$/],
  ["gear_position", /^P(070[5-9]|0850)$/],
  ["dpf", /^P(2002|242F|245[23]|2463)$/],
  ["intake_flap", /^P2008$/],
  ["adblue", /^P20EE$/],
];

export function codeHelpKey(code: string): CodeHelpKey {
  const c = code.toUpperCase();
  const known = families.find(([, pattern]) => pattern.test(c));
  if (known) return known[0];
  const system = dtcCategory(c);
  return system === "transmission" ? "gearbox" : system;
}
