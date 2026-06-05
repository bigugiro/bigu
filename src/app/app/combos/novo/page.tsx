import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { NovoComboForm } from "./NovoComboForm";

export const metadata = { title: "Novo combo · Bigu" };

export default async function NovoComboPage() {
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  // Anúncios disponíveis: ativos da própria empresa OU da view pública
  // (pega todos ativos visíveis ao usuário via RLS de anúncios)
  const { data: meus } = await supabase
    .from("anuncios")
    .select("id, titulo, preco, desconto_pct, empresa_id")
    .eq("empresa_id", empresa?.id ?? "")
    .eq("status", "ativo");

  const { data: outros } = await supabase
    .from("anuncios_publicos")
    .select("id, titulo, preco, desconto_pct, empresa_id, fornecedor_nome")
    .neq("empresa_id", empresa?.id ?? "")
    .limit(80);

  const meusList = (meus ?? []).map((a) => ({
    id: a.id,
    titulo: a.titulo,
    preco: Number(a.preco),
    desconto_pct: Number(a.desconto_pct ?? 0),
    fornecedor: "Meu anúncio",
  }));
  const outrosList = (outros ?? []).map((a) => ({
    id: a.id,
    titulo: a.titulo,
    preco: Number(a.preco),
    desconto_pct: Number(a.desconto_pct ?? 0),
    fornecedor: a.fornecedor_nome ?? "Outro fornecedor",
  }));

  return (
    <div className="max-w-3xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Vender</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Novo combo
      </h1>
      <p className="mt-1 text-sm text-cloud/70">
        Selecione 2 ou mais anúncios. Compradores adicionam todos de uma vez.
      </p>

      <div className="mt-8">
        <NovoComboForm meus={meusList} outros={outrosList} />
      </div>
    </div>
  );
}
