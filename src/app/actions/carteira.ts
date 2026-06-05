"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type CarteiraState = { error?: string; ok?: boolean };

export async function salvarChavePixAction(
  _: CarteiraState,
  formData: FormData,
): Promise<CarteiraState> {
  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const chave = String(formData.get("pix_chave") ?? "").trim();
  const tipo = String(formData.get("pix_tipo") ?? "cpf");
  if (!chave) return { error: "Informe uma chave PIX." };

  const supabase = await createClient();
  // garante carteira existindo
  await supabase
    .from("carteiras")
    .upsert({ empresa_id: empresa.id }, { onConflict: "empresa_id" });

  const { error } = await supabase
    .from("carteiras")
    .update({ pix_chave: chave, pix_tipo: tipo })
    .eq("empresa_id", empresa.id);
  if (error) return { error: error.message };

  revalidatePath("/app/carteira");
  return { ok: true };
}

export async function solicitarSaqueAction(
  _: CarteiraState,
  formData: FormData,
): Promise<CarteiraState> {
  const valor = Number(
    String(formData.get("valor") ?? "0").replace(",", "."),
  );
  if (!Number.isFinite(valor) || valor <= 0) {
    return { error: "Valor inválido." };
  }
  const descricao = String(formData.get("descricao") ?? "").trim() || null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("solicitar_saque", {
    p_valor: valor,
    p_descricao: descricao,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/carteira");
  revalidatePath("/app/financeiro");
  return { ok: true };
}

export async function cancelarSaqueAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancelar_saque", { p_id: id });
  if (error) {
    redirect(`/app/carteira?erro=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/app/carteira");
}
