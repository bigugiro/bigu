"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type ProdutoState = { error?: string };

const GENEROS = ["feminino", "masculino", "unissex", "infantil"] as const;

export async function criarProdutoAction(
  _: ProdutoState,
  formData: FormData,
): Promise<ProdutoState> {
  const sku = String(formData.get("sku") ?? "").trim();
  const titulo = String(formData.get("titulo") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const generoRaw = String(formData.get("genero") ?? "").trim();
  const genero = (GENEROS as readonly string[]).includes(generoRaw)
    ? (generoRaw as (typeof GENEROS)[number])
    : null;
  const precoCustoRaw = String(formData.get("preco_custo") ?? "").trim();
  const precoTabelaRaw = String(formData.get("preco_tabela") ?? "").trim();

  if (!sku || !titulo) return { error: "Informe SKU e título." };

  function parsePreco(v: string): number | null {
    if (!v) return null;
    const n = Number(v.replace(",", "."));
    if (Number.isNaN(n) || n < 0) return null;
    return n;
  }

  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const supabase = await createClient();
  const { error } = await supabase.from("produtos").insert({
    empresa_id: empresa.id,
    sku,
    titulo,
    descricao,
    genero,
    preco_custo: parsePreco(precoCustoRaw),
    preco_tabela: parsePreco(precoTabelaRaw),
    status: "rascunho",
  });
  if (error) return { error: error.message };

  revalidatePath("/app/estoque");
  redirect("/app/estoque");
}
