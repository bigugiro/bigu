"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";

export type AnuncioState = { error?: string };

const TIPOS = ["avulsa", "kit", "lote", "combo"] as const;
const MOTIVOS = ["ponta_grade", "sobra_colecao", "excesso", "devolucao", "lancamento"] as const;

function parseDecimal(v: string): number | null {
  if (!v) return null;
  const n = Number(v.replace(",", "."));
  if (Number.isNaN(n) || n < 0) return null;
  return n;
}
function parseInt0(v: string, fallback = 0): number {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? fallback : n;
}

export async function criarAnuncioAction(
  _: AnuncioState,
  formData: FormData,
): Promise<AnuncioState> {
  const produtoId = String(formData.get("produto_id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const tipoRaw = String(formData.get("tipo") ?? "avulsa");
  const tipo = (TIPOS as readonly string[]).includes(tipoRaw)
    ? (tipoRaw as (typeof TIPOS)[number])
    : "avulsa";
  const preco = parseDecimal(String(formData.get("preco") ?? ""));
  const descontoPct = parseDecimal(String(formData.get("desconto_pct") ?? ""));
  const qtdMinima = Math.max(1, parseInt0(String(formData.get("qtd_minima") ?? "1"), 1));
  const qtdDisponivel = Math.max(
    0,
    parseInt0(String(formData.get("qtd_disponivel") ?? "0"), 0),
  );
  const motivoRaw = String(formData.get("motivo") ?? "");
  const motivo = (MOTIVOS as readonly string[]).includes(motivoRaw)
    ? (motivoRaw as (typeof MOTIVOS)[number])
    : null;

  if (!produtoId) return { error: "Selecione um produto." };
  if (!titulo) return { error: "Informe o título." };
  if (preco == null) return { error: "Informe um preço válido." };

  const empresa = await getEmpresaAtiva();
  if (!empresa) return { error: "Empresa ativa não encontrada." };

  const supabase = await createClient();

  // Confirma posse do produto
  const { data: prod } = await supabase
    .from("produtos")
    .select("id, empresa_id")
    .eq("id", produtoId)
    .maybeSingle();
  if (!prod || prod.empresa_id !== empresa.id) {
    return { error: "Produto não encontrado." };
  }

  const { error } = await supabase.from("anuncios").insert({
    empresa_id: empresa.id,
    produto_id: produtoId,
    tipo,
    titulo,
    descricao,
    preco,
    desconto_pct: descontoPct,
    qtd_minima: qtdMinima,
    qtd_disponivel: qtdDisponivel,
    motivo,
    status: "rascunho",
  });
  if (error) return { error: error.message };

  revalidatePath("/app/anuncios");
  redirect("/app/anuncios");
}

export async function publicarAnuncioAction(formData: FormData) {
  const anuncioId = String(formData.get("anuncio_id") ?? "");
  if (!anuncioId) return;
  const supabase = await createClient();
  await supabase
    .from("anuncios")
    .update({ status: "ativo", publicado_em: new Date().toISOString() })
    .eq("id", anuncioId);
  revalidatePath("/app/anuncios");
}

export async function pausarAnuncioAction(formData: FormData) {
  const anuncioId = String(formData.get("anuncio_id") ?? "");
  if (!anuncioId) return;
  const supabase = await createClient();
  await supabase.from("anuncios").update({ status: "pausado" }).eq("id", anuncioId);
  revalidatePath("/app/anuncios");
}
