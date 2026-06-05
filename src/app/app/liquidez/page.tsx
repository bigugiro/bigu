import Link from "next/link";
import { ArrowRight, Gauge, RefreshCw, Sparkles, TrendingDown, TrendingUp } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { recalcularLiquidezAction } from "@/app/actions/liquidez";

export const metadata = { title: "Liquidez · Bigu" };

const ZONA_LABEL: Record<string, string> = {
  saudavel: "Saudável",
  atencao: "Atenção",
  encalhe: "Encalhe",
};

const ZONA_TONE: Record<string, string> = {
  saudavel: "text-teal border-teal/40 bg-teal/10",
  atencao: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  encalhe: "text-rose-300 border-rose-500/40 bg-rose-500/10",
};

interface LinhaLiquidez {
  id: string;
  titulo: string;
  sku: string | null;
  score: number;
  zona: string;
  saldo_total: number;
  dias_sem_movimento: number;
  saidas_30d: number;
  atualizado_em: string | null;
}

export default async function LiquidezPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; ok?: string }>;
}) {
  const { erro, ok } = await searchParams;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("produtos_com_liquidez")
    .select(
      "id, titulo, sku, score, zona, saldo_total, dias_sem_movimento, saidas_30d, atualizado_em",
    )
    .order("score", { ascending: true })
    .limit(200);

  const linhas = (data ?? []) as LinhaLiquidez[];

  const counts = linhas.reduce(
    (acc, l) => {
      acc[l.zona] = (acc[l.zona] ?? 0) + 1;
      return acc;
    },
    { saudavel: 0, atencao: 0, encalhe: 0 } as Record<string, number>,
  );

  const algumAtualizado = linhas.find((l) => l.atualizado_em);

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cloud/50">Inteligência</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            Índice de Liquidez
          </h1>
          <p className="mt-1 max-w-xl text-sm text-cloud/70">
            Score 0–100 por produto: combina dias sem movimento, saldo parado e
            saídas dos últimos 30 dias. Quanto menor, mais encalhado.
          </p>
        </div>
        <form action={recalcularLiquidezAction}>
          <Button type="submit" variant="outline">
            <RefreshCw />
            Recalcular agora
          </Button>
        </form>
      </div>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}
      {ok && (
        <div className="mt-4 rounded-lg border border-teal/40 bg-teal/10 p-3 text-sm text-teal flex items-center gap-2">
          <Sparkles className="size-4" />
          Índice recalculado.
        </div>
      )}

      {/* Resumo por zona */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <ZonaCard
          icon={<TrendingUp className="size-5 text-teal" />}
          zona="saudavel"
          count={counts.saudavel}
          legend="Score ≥ 70"
        />
        <ZonaCard
          icon={<Gauge className="size-5 text-amber-300" />}
          zona="atencao"
          count={counts.atencao}
          legend="Score 40–69"
        />
        <ZonaCard
          icon={<TrendingDown className="size-5 text-rose-300" />}
          zona="encalhe"
          count={counts.encalhe}
          legend="Score < 40"
        />
      </div>

      {/* Ranking */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-cloud">
            Ranking — pior primeiro
          </h2>
          {algumAtualizado?.atualizado_em && (
            <span className="text-[11px] uppercase tracking-widest text-cloud/40">
              Calculado em{" "}
              {new Date(algumAtualizado.atualizado_em).toLocaleString("pt-BR")}
            </span>
          )}
        </div>

        {error ? (
          <p className="mt-6 text-rose-300">Erro: {error.message}</p>
        ) : linhas.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <Gauge className="mx-auto size-8 text-teal" />
            <h3 className="font-display mt-4 text-lg font-semibold text-cloud">
              Sem produtos para calcular ainda
            </h3>
            <p className="mt-2 text-sm text-cloud/70">
              Cadastre produtos e movimente estoque para o índice começar a
              funcionar.
            </p>
            <div className="mt-6">
              <Link href="/app/estoque/novo">
                <Button>Cadastrar produto</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card/60">
            <table className="w-full text-sm">
              <thead className="bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
                <tr>
                  <th className="px-5 py-3 text-left">Produto</th>
                  <th className="px-5 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-left">Zona</th>
                  <th className="px-5 py-3 text-right">Saldo</th>
                  <th className="px-5 py-3 text-right">Dias parado</th>
                  <th className="px-5 py-3 text-right">Saídas 30d</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {linhas.map((l) => (
                  <tr key={l.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 text-cloud">
                      <div className="font-medium">{l.titulo}</div>
                      {l.sku && (
                        <div className="font-mono text-[11px] text-cloud/40">
                          {l.sku}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <ScoreBar score={l.score} />
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                          ZONA_TONE[l.zona] ?? ""
                        }`}
                      >
                        {ZONA_LABEL[l.zona] ?? l.zona}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                      {l.saldo_total.toLocaleString("pt-BR")}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/60">
                      {l.dias_sem_movimento}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/60">
                      {l.saidas_30d}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/app/estoque/${l.id}`}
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
    </div>
  );
}

function ZonaCard({
  icon,
  zona,
  count,
  legend,
}: {
  icon: React.ReactNode;
  zona: keyof typeof ZONA_LABEL;
  count: number;
  legend: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-5">
      <div className="flex items-center justify-between">
        <span className="size-10 rounded-xl bg-muted flex items-center justify-center">
          {icon}
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
            ZONA_TONE[zona]
          }`}
        >
          {ZONA_LABEL[zona]}
        </span>
      </div>
      <p className="mt-4 font-mono text-3xl tabular text-cloud">{count}</p>
      <p className="mt-1 text-xs uppercase tracking-widest text-cloud/50">
        {legend}
      </p>
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const tone =
    score >= 70
      ? "bg-teal"
      : score >= 40
        ? "bg-amber-300"
        : "bg-rose-400";
  return (
    <div className="flex items-center justify-end gap-2">
      <div className="h-1.5 w-20 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full ${tone}`}
          style={{ width: `${Math.max(2, score)}%` }}
        />
      </div>
      <span className="font-mono tabular text-cloud w-7 text-right">
        {score}
      </span>
    </div>
  );
}
