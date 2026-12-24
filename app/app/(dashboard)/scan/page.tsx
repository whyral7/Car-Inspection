import type { Metadata } from "next";
import { carTitle } from "@/lib/format";
import { getT } from "@/lib/i18n.server";
import { getCurrentProfile } from "@/lib/profile";
import { Scanner } from "./scanner";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t.obd.title };
}

/** OBD2 scan: everything runs in the browser over Bluetooth; only the fix guidance and "Add to a report" call the server. */
export default async function ScanPage({ searchParams }: PageProps<"/app/scan">) {
  const { car } = await searchParams;
  const { supabase, profile } = await getCurrentProfile();
  const { data } = await supabase.from("cars").select("id, reg_number, make, model, variant, year").order("created_at", { ascending: false });
  // The scanner still works if the list doesn't load.
  const cars = (data ?? []).map((c) => ({ id: c.id, reg: c.reg_number, title: carTitle(c) }));
  return <Scanner cars={cars} carId={typeof car === "string" ? car : null} buying={profile.user_type === "buyer"} />;
}
