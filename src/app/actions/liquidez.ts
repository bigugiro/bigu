"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export async function recalcularLiquidezAction() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("recalcular_liquidez_empresa");
  if (error) {
    redirect(`/app/liquidez?erro=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/app/liquidez");
  revalidatePath("/app");
  redirect("/app/liquidez?ok=1");
}
