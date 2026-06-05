import { MapPin, Store } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { fmtBRL, MOTIVO_LABEL, TIPO_LABEL } from "@/lib/format";
import { AddToCart } from "./AddToCart";

export const metadata = { title: "Mercado · Bigu" };

interface AnuncioPublico {
  id: string;
  tipo: string;
  titulo: string;
  preco: number;
  desconto_pct: number | null;
  qtd_minima: number;
  motivo: string | null;
  fornecedor_nome: string | null;
  fornecedor_cidade: string | null;
  fornecedor_uf: string | null;
}

export default async function MercadoPage() {
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  let query = supabase
    .from("anuncios_publicos")
    .select(
      "id, tipo, titulo, preco, desconto_pct, qtd_minima, motivo, empresa_id, fornecedor_nome, fornecedor_cidade, fornecedor_uf",
    )
    .order("publicado_em", { ascending: false })
    .limit(60);

  if (empresa) query = query.neq("empresa_id", empresa.id);

  const { data, error } = await query;
  const anuncios = (data ?? []) as AnuncioPublico[];

  return (
    <div className="max-w-5xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Comprar</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Mercado
      </h1>
      <p className="mt-1 text-sm text-cloud/70">
        Ofertas de outros fornecedores. Adicione ao carrinho e feche o pedido com PIX.
      </p>

      {error ? (
        <p className="mt-8 text-rose-300">Erro: {error.message}</p>
      ) : anuncios.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Store className="mx-auto size-8 text-teal" />
          <h2 className="font-display mt-4 text-xl font-semibold text-cloud">
            Nenhuma oferta de outros fornecedores ainda
          </h2>
          <p className="mt-2 text-sm text-cloud/70">
            Assim que outras empresas publicarem anúncios, eles aparecem aqui.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {anuncios.map((a) => {
            const precoEfetivo = a.desconto_pct
              ? Number(a.preco) * (1 - Number(a.desconto_pct) / 100)
              : Number(a.preco);
            return (
              <div
                key={a.id}
                className="rounded-2xl border border-border bg-card/60 p-5 flex flex-col"
              >
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-cloud/50">
                  <span>{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
                  {a.motivo && (
                    <>
                      <span className="opacity-40">·</span>
                      <span>{MOTIVO_LABEL[a.motivo] ?? a.motivo}</span>
                    </>
                  )}
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-cloud">
                  {a.titulo}
                </h3>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-cloud/60">
                  <MapPin className="size-3.5" />
                  {a.fornecedor_nome ?? "Fornecedor"}
                  {a.fornecedor_uf && ` · ${a.fornecedor_cidade ?? ""}/${a.fornecedor_uf}`}
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-mono text-xl tabular text-cloud">
                    {fmtBRL(precoEfetivo)}
                  </span>
                  {a.desconto_pct ? (
                    <span className="font-mono text-sm tabular text-cloud/40 line-through">
                      {fmtBRL(a.preco)}
                    </span>
                  ) : null}
                  <span className="text-xs text-cloud/50">mín. {a.qtd_minima}</span>
                </div>

                <div className="mt-4 pt-4 border-t border-border">
                  <AddToCart anuncioId={a.id} qtdMinima={a.qtd_minima} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
