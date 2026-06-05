import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Layers, Pause, Play, Store } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { Button } from "@/components/ui/button";
import { fmtBRL } from "@/lib/format";
import { pausarComboAction, publicarComboAction } from "@/app/actions/combo";

export const metadata = { title: "Combo · Bigu" };

interface ItemRow {
  id: string;
  qtd: number;
  anuncios:
    | {
        id: string;
        titulo: string;
        preco: number;
        desconto_pct: number | null;
        empresa_id: string;
      }
    | {
        id: string;
        titulo: string;
        preco: number;
        desconto_pct: number | null;
        empresa_id: string;
      }[]
    | null;
}

export default async function ComboDetalhePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  const { data: combo } = await supabase
    .from("combos")
    .select("id, titulo, descricao, desconto_pct, status, empresa_id, publicado_em")
    .eq("id", id)
    .maybeSingle();
  if (!combo) notFound();

  const ehDono = empresa?.id === combo.empresa_id;

  const { data: itensRaw } = await supabase
    .from("combo_itens")
    .select(
      "id, qtd, anuncios:anuncio_id(id, titulo, preco, desconto_pct, empresa_id)",
    )
    .eq("combo_id", id);
  const itens = (itensRaw ?? []) as ItemRow[];

  function unwrap(rel: ItemRow["anuncios"]) {
    return Array.isArray(rel) ? rel[0] : rel;
  }

  const subtotal = itens.reduce((acc, it) => {
    const a = unwrap(it.anuncios);
    if (!a) return acc;
    return (
      acc +
      it.qtd * Number(a.preco) * (1 - Number(a.desconto_pct ?? 0) / 100)
    );
  }, 0);
  const precoFinal = subtotal * (1 - Number(combo.desconto_pct) / 100);
  const fornecedoresDistintos = new Set(
    itens.map((it) => unwrap(it.anuncios)?.empresa_id).filter(Boolean),
  ).size;

  return (
    <div className="max-w-3xl">
      <Link
        href="/app/combos"
        className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud"
      >
        <ArrowLeft className="size-4" />
        Voltar aos combos
      </Link>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cloud/50">Combo</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            {combo.titulo}
          </h1>
          {combo.descricao && (
            <p className="mt-2 max-w-xl text-sm text-cloud/70">{combo.descricao}</p>
          )}
        </div>
        <StatusBadge status={combo.status} />
      </div>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}

      {/* Itens */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card/60">
        <table className="w-full text-sm">
          <thead className="bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
            <tr>
              <th className="px-5 py-3 text-left">Item</th>
              <th className="px-5 py-3 text-right">Qtd</th>
              <th className="px-5 py-3 text-right">Unit.</th>
              <th className="px-5 py-3 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {itens.map((it) => {
              const a = unwrap(it.anuncios);
              if (!a) return null;
              const unit =
                Number(a.preco) * (1 - Number(a.desconto_pct ?? 0) / 100);
              return (
                <tr key={it.id}>
                  <td className="px-5 py-3 text-cloud">{a.titulo}</td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/70">
                    {it.qtd}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/70">
                    {fmtBRL(unit)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                    {fmtBRL(unit * it.qtd)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totais */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat
          icon={<Layers className="size-5 text-violet" />}
          label="Itens"
          value={String(itens.length)}
        />
        <Stat
          icon={<Store className="size-5 text-magenta" />}
          label="Fornecedores"
          value={String(fornecedoresDistintos)}
        />
        <Stat
          label="Preço final"
          value={fmtBRL(precoFinal)}
          legend={
            Number(combo.desconto_pct) > 0
              ? `${Number(combo.desconto_pct).toFixed(0)}% off · de ${fmtBRL(subtotal)}`
              : undefined
          }
          strong
        />
      </div>

      {/* Ações dono */}
      {ehDono && (
        <div className="mt-8 flex gap-3">
          {combo.status !== "ativo" && (
            <form action={publicarComboAction}>
              <input type="hidden" name="id" value={combo.id} />
              <Button type="submit">
                <Play />
                Publicar
              </Button>
            </form>
          )}
          {combo.status === "ativo" && (
            <form action={pausarComboAction}>
              <input type="hidden" name="id" value={combo.id} />
              <Button type="submit" variant="outline">
                <Pause />
                Pausar
              </Button>
            </form>
          )}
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
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs uppercase tracking-widest ${
        map[status] ?? ""
      }`}
    >
      {status}
    </span>
  );
}

function Stat({
  icon,
  label,
  value,
  legend,
  strong,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  legend?: string;
  strong?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-5">
      {icon && (
        <span className="size-10 rounded-xl bg-muted inline-flex items-center justify-center">
          {icon}
        </span>
      )}
      <p
        className={`mt-4 font-mono tabular ${
          strong ? "text-3xl text-teal" : "text-2xl text-cloud"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs uppercase tracking-widest text-cloud/50">
        {label}
      </p>
      {legend && <p className="mt-1 text-[11px] text-cloud/50">{legend}</p>}
    </div>
  );
}
