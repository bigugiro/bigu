"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type CarrinhoState = { error?: string; ok?: boolean };

/** Retorna o carrinho aberto da empresa; cria se não existir. */
async function obterOuCriarCarrinho(): Promise<
  { id: string; empresaId: string } | { error: string }
> {
  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const supabase = await createClient();
  const { data: existente } = await supabase
    .from("carrinhos")
    .select("id")
    .eq("comprador_empresa_id", empresa.id)
    .eq("status", "aberto")
    .maybeSingle();

  if (existente?.id) return { id: existente.id, empresaId: empresa.id };

  const { data: novo, error } = await supabase
    .from("carrinhos")
    .insert({ comprador_empresa_id: empresa.id, status: "aberto" })
    .select("id")
    .single();
  if (error) return { error: error.message };
  return { id: novo.id, empresaId: empresa.id };
}

export async function adicionarAoCarrinhoAction(
  _: CarrinhoState,
  formData: FormData,
): Promise<CarrinhoState> {
  const anuncioId = String(formData.get("anuncio_id") ?? "");
  const qtd = Math.max(1, Number.parseInt(String(formData.get("qtd") ?? "1"), 10) || 1);
  if (!anuncioId) return { error: "Anúncio inválido." };

  const supabase = await createClient();

  // Lê o anúncio (precisa estar ativo) e calcula preço efetivo
  const { data: anuncio, error: aerr } = await supabase
    .from("anuncios")
    .select("id, empresa_id, preco, desconto_pct, status, qtd_minima")
    .eq("id", anuncioId)
    .maybeSingle();
  if (aerr) return { error: aerr.message };
  if (!anuncio || anuncio.status !== "ativo") {
    return { error: "Anúncio indisponível." };
  }

  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };
  if (anuncio.empresa_id === empresa.id) {
    return { error: "Você não pode comprar o próprio anúncio." };
  }

  const precoUnit = anuncio.desconto_pct
    ? Number(anuncio.preco) * (1 - Number(anuncio.desconto_pct) / 100)
    : Number(anuncio.preco);
  const qtdFinal = Math.max(qtd, anuncio.qtd_minima ?? 1);

  const carrinho = await obterOuCriarCarrinho();
  if ("error" in carrinho) return { error: carrinho.error };

  // upsert por (carrinho, anuncio): se já existe, soma a qtd
  const { data: itemExistente } = await supabase
    .from("carrinho_itens")
    .select("id, qtd")
    .eq("carrinho_id", carrinho.id)
    .eq("anuncio_id", anuncioId)
    .maybeSingle();

  if (itemExistente?.id) {
    const { error } = await supabase
      .from("carrinho_itens")
      .update({ qtd: itemExistente.qtd + qtdFinal, preco_unit: precoUnit })
      .eq("id", itemExistente.id);
    if (error) return { error: error.message };
  } else {
    const { error } = await supabase.from("carrinho_itens").insert({
      carrinho_id: carrinho.id,
      anuncio_id: anuncioId,
      qtd: qtdFinal,
      preco_unit: precoUnit,
    });
    if (error) return { error: error.message };
  }

  revalidatePath("/app/carrinho");
  revalidatePath("/app/mercado");
  return { ok: true };
}

export async function atualizarItemAction(formData: FormData) {
  const itemId = String(formData.get("item_id") ?? "");
  const qtd = Number.parseInt(String(formData.get("qtd") ?? "1"), 10);
  if (!itemId) return;
  const supabase = await createClient();
  if (Number.isNaN(qtd) || qtd <= 0) {
    await supabase.from("carrinho_itens").delete().eq("id", itemId);
  } else {
    await supabase.from("carrinho_itens").update({ qtd }).eq("id", itemId);
  }
  revalidatePath("/app/carrinho");
}

export async function removerItemAction(formData: FormData) {
  const itemId = String(formData.get("item_id") ?? "");
  if (!itemId) return;
  const supabase = await createClient();
  await supabase.from("carrinho_itens").delete().eq("id", itemId);
  revalidatePath("/app/carrinho");
}

export async function finalizarPedidoAction(formData: FormData) {
  const carrinhoId = String(formData.get("carrinho_id") ?? "");
  if (!carrinhoId) return;
  const supabase = await createClient();
  const { data: pedidoId, error } = await supabase.rpc("finalizar_pedido", {
    p_carrinho_id: carrinhoId,
    p_forma_pagamento: "pix",
  });
  if (error) {
    redirect(`/app/carrinho?erro=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/app/pedidos");
  redirect(`/app/pedidos/${pedidoId}`);
}
