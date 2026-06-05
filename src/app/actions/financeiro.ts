"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type FinanceiroState = { error?: string; ok?: boolean };

export async function criarLancamentoAction(
  _: FinanceiroState,
  formData: FormData,
): Promise<FinanceiroState> {
  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const tipo = String(formData.get("tipo") ?? "receita");
  if (tipo !== "receita" && tipo !== "despesa") {
    return { error: "Tipo inválido." };
  }
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (!descricao) return { error: "Descrição obrigatória." };

  const valorStr = String(formData.get("valor") ?? "0").replace(",", ".");
  const valor = Number(valorStr);
  if (!Number.isFinite(valor) || valor <= 0) {
    return { error: "Valor inválido." };
  }

  const competencia =
    String(formData.get("data_competencia") ?? "") ||
    new Date().toISOString().slice(0, 10);
  const status = String(formData.get("status") ?? "previsto");
  const dataPagamento =
    status === "pago"
      ? String(formData.get("data_pagamento") ?? competencia)
      : null;

  const supabase = await createClient();
  const { error } = await supabase.from("lancamentos").insert({
    empresa_id: empresa.id,
    tipo,
    origem: "manual",
    status,
    valor,
    descricao,
    data_competencia: competencia,
    data_pagamento: dataPagamento,
  });
  if (error) return { error: error.message };

  revalidatePath("/app/financeiro");
  return { ok: true };
}

export async function pagarLancamentoAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase
    .from("lancamentos")
    .update({
      status: "pago",
      data_pagamento: new Date().toISOString().slice(0, 10),
    })
    .eq("id", id);
  revalidatePath("/app/financeiro");
}

export async function removerLancamentoAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.from("lancamentos").delete().eq("id", id);
  if (error) {
    redirect(`/app/financeiro?erro=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/app/financeiro");
}
