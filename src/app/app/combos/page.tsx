import Link from "next/link";
import { ArrowRight, Layers, Plus } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Combos · Bigu" };

interface Linha {
  id: string;
  titulo: string;
  status: string;
  desconto_pct: number;
  publicado_em: string | null;
  combo_itens: { count: number }[] | null;
}

export default async function CombosPage() {
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();
  const { data, error } = await supabase
    .from("combos")
    .select("id, titulo, status, desconto_pct, publicado_em, combo_itens(count)")
    .eq("empresa_id", empresa?.id ?? "")
    .order("created_at", { ascending: false });
  const combos = (data ?? []) as Linha[];

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cloud/50">Vender</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            Combos
          </h1>
          <p className="mt-1 max-w-xl text-sm text-cloud/70">
            Monte ofertas multi-fornecedor agrupando seus anúncios e de
            parceiros. Compradores adicionam o combo inteiro ao carrinho.
          </p>
        </div>
        <Link href="/app/combos/novo">
          <Button>
            <Plus />
            Novo combo
          </Button>
        </Link>
      </div>

      {error ? (
        <p className="mt-6 text-rose-300">Erro: {error.message}</p>
      ) : combos.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Layers className="mx-auto size-8 text-teal" />
          <h2 className="font-display mt-4 text-xl font-semibold text-cloud">
            Nenhum combo ainda
          </h2>
          <p className="mt-2 text-sm text-cloud/70">
            Junte 2 ou mais anúncios em uma oferta com desconto.
          </p>
          <div className="mt-6">
            <Link href="/app/combos/novo">
              <Button>Criar primeiro combo</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card/60">
          <table className="w-full text-sm">
            <thead className="bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
              <tr>
                <th className="px-5 py-3 text-left">Título</th>
                <th className="px-5 py-3 text-right">Itens</th>
                <th className="px-5 py-3 text-right">Desconto</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {combos.map((c) => (
                <tr key={c.id} className="hover:bg-muted/40">
                  <td className="px-5 py-3 text-cloud">{c.titulo}</td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/70">
                    {c.combo_itens?.[0]?.count ?? 0}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/70">
                    {Number(c.desconto_pct).toFixed(0)}%
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/app/combos/${c.id}`}
                      className="inline-flex items-center gap-1 text-xs text-teal hover:underline"
                    >
                      Abrir <ArrowRight className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    rascunho: "text-cloud/60 border-border bg-muted",
    ativo: "text-teal border-teal/40 bg-teal/10",
    pausado: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
        map[status] ?? ""
      }`}
    >
      {status}
    </span>
  );
}
