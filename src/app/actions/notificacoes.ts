"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export async function marcarTodasLidasAction() {
  const supabase = await createClient();
  await supabase.rpc("marcar_notificacoes_lidas");
  revalidatePath("/app/notificacoes");
  revalidatePath("/app", "layout");
}

export async function marcarLidaAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("notificacoes").update({ lida: true }).eq("id", id);
  revalidatePath("/app/notificacoes");
  revalidatePath("/app", "layout");
}
