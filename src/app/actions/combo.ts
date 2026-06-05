"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type ComboState = { error?: string; ok?: boolean; id?: string };

export async function criarComboAction(
  _: ComboState,
  formData: FormData,
): Promise<ComboState> {
  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!titulo) return { error: "Título obrigatório." };
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const desconto = Number(
    String(formData.get("desconto_pct") ?? "0").replace(",", "."),
  );

  const ids = formData.getAll("anuncio_id").map(String).filter(Boolean);
  if (ids.length < 2) {
    return { error: "Selecione pelo menos 2 anúncios para montar o combo." };
  }

  const supabase = await createClient();
  const { data: combo, error } = await supabase
    .from("combos")
    .insert({
      empresa_id: empresa.id,
      titulo,
      descricao,
      desconto_pct: Number.isFinite(desconto) ? desconto : 0,
    })
    .select("id")
    .single();
  if (error || !combo) return { error: error?.message ?? "Erro ao criar combo." };

  const { error: ierr } = await supabase
    .from("combo_itens")
    .insert(ids.map((anuncio_id) => ({ combo_id: combo.id, anuncio_id, qtd: 1 })));
  if (ierr) return { error: ierr.message };

  revalidatePath("/app/combos");
  redirect(`/app/combos/${combo.id}`);
}

export async function publicarComboAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("publicar_combo", { p_combo_id: id });
  if (error) redirect(`/app/combos/${id}?erro=${encodeURIComponent(error.message)}`);
  revalidatePath(`/app/combos/${id}`);
  revalidatePath("/app/combos");
}

export async function pausarComboAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("pausar_combo", { p_combo_id: id });
  if (error) redirect(`/app/combos/${id}?erro=${encodeURIComponent(error.message)}`);
  revalidatePath(`/app/combos/${id}`);
  revalidatePath("/app/combos");
}

export async function adicionarComboAoCarrinhoAction(
  _: ComboState,
  formData: FormData,
): Promise<ComboState> {
  const id = String(formData.get("combo_id") ?? "");
  if (!id) return { error: "Combo inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("adicionar_combo_ao_carrinho", {
    p_combo_id: id,
  });
  if (error) return { error: error.message };
  revalidatePath("/app/carrinho");
  revalidatePath("/app/mercado");
  return { ok: true };
}
