"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type GradeState = { error?: string; ok?: boolean };

export async function criarGradeAction(
  _: GradeState,
  formData: FormData,
): Promise<GradeState> {
  const produtoId = String(formData.get("produto_id") ?? "");
  const cor = String(formData.get("cor") ?? "").trim() || null;
  const tamanho = String(formData.get("tamanho") ?? "").trim() || null;
  const codigoBarras =
    String(formData.get("codigo_barras") ?? "").trim() || null;
  const saldoRaw = String(formData.get("saldo") ?? "0").trim();
  const saldo = Number.parseInt(saldoRaw, 10);

  if (!produtoId) return { error: "Produto inválido." };
  if (!cor && !tamanho) {
    return { error: "Informe ao menos cor ou tamanho." };
  }
  if (Number.isNaN(saldo) || saldo < 0) return { error: "Saldo inválido." };

  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const supabase = await createClient();

  // Confirma que o produto pertence à empresa ativa (RLS também garante)
  const { data: prod } = await supabase
    .from("produtos")
    .select("id, empresa_id")
    .eq("id", produtoId)
    .maybeSingle();
  if (!prod || prod.empresa_id !== empresa.id) {
    return { error: "Produto não encontrado." };
  }

  const { data: grade, error } = await supabase
    .from("grades")
    .insert({
      produto_id: produtoId,
      cor,
      tamanho,
      codigo_barras: codigoBarras,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };

  if (saldo > 0) {
    const { error: estErr } = await supabase.from("estoque").insert({
      empresa_id: empresa.id,
      grade_id: grade.id,
      saldo,
      reservado: 0,
      deposito: "principal",
    });
    if (estErr) return { error: estErr.message };

    await supabase.from("estoque_mov").insert({
      empresa_id: empresa.id,
      grade_id: grade.id,
      tipo: "entrada",
      qtd: saldo,
      motivo: "cadastro inicial",
    });
  }

  revalidatePath(`/app/estoque/${produtoId}`);
  return { ok: true };
}
