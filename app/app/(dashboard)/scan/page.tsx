import type { Metadata } from "next";
import { getT } from "@/lib/i18n.server";
import { Scanner } from "./scanner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.obd.title };
}

/** OBD2 scan: everything runs in the browser over Bluetooth; only the fix guidance calls the server. */
export default function ScanPage() {
  return <Scanner />;
}
