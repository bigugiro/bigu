import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Trash2,
  Wallet,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { fmtBRL } from "@/lib/format";
import {
  pagarLancamentoAction,
  removerLancamentoAction,
} from "@/app/actions/financeiro";
import { NovoLancamentoForm } from "./NovoLancamentoForm";

export const metadata = { title: "Financeiro · Bigu" };

interface Lanc {
  id: string;
  tipo: "receita" | "despesa";
  origem: "pedido" | "manual" | "taxa" | "frete";
  status: "previsto" | "pago" | "cancelado";
  valor: number;
  descricao: string;
  data_competencia: string;
  data_pagamento: string | null;
  ref_pedido: string | null;
}

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; erro?: string }>;
}) {
  const { mes, erro } = await searchParams;
  const hoje = new Date();
  const mesAtual = mes ?? `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;

  const inicio = `${mesAtual}-01`;
  const [ano, mesNum] = mesAtual.split("-").map(Number);
  const proximoMes = new Date(ano, mesNum, 1).toISOString().slice(0, 10);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lancamentos")
    .select(
      "id, tipo, origem, status, valor, descricao, data_competencia, data_pagamento, ref_pedido",
    )
    .gte("data_competencia", inicio)
    .lt("data_competencia", proximoMes)
    .order("data_competencia", { ascending: false })
    .order("created_at", { ascending: false });

  const lancamentos = (data ?? []) as Lanc[];

  const tot = lancamentos.reduce(
    (acc, l) => {
      const v = Number(l.valor);
      if (l.status === "cancelado") return acc;
      if (l.tipo === "receita") {
        if (l.status === "pago") acc.recebido += v;
        else acc.aReceber += v;
      } else {
        if (l.status === "pago") acc.pago += v;
        else acc.aPagar += v;
      }
      return acc;
    },
    { recebido: 0, aReceber: 0, pago: 0, aPagar: 0 },
  );

  const saldoPrevisto = tot.recebido + tot.aReceber - tot.pago - tot.aPagar;
  const saldoRealizado = tot.recebido - tot.pago;

  function mesAjuste(delta: number) {
    const d = new Date(ano, mesNum - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  const labelMes = new Date(`${mesAtual}-15T00:00:00`).toLocaleDateString(
    "pt-BR",
    { month: "long", year: "numeric" },
  );

  return (
    <div className="max-w-5xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Gestão</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Financeiro
      </h1>
      <p className="mt-1 text-sm text-cloud/70">
        Lançamentos de receita e despesa. Vendas pagas no marketplace viram
        receita automaticamente.
      </p>

      {/* Navegação por mês */}
      <div className="mt-6 flex items-center gap-2">
        <Link
          href={`/app/financeiro?mes=${mesAjuste(-1)}`}
          className="rounded-lg border border-border bg-card/40 px-3 py-1.5 text-sm text-cloud/70 hover:text-cloud"
        >
          ←
        </Link>
        <span className="px-3 text-sm font-medium text-cloud capitalize">
          {labelMes}
        </span>
        <Link
          href={`/app/financeiro?mes=${mesAjuste(1)}`}
          className="rounded-lg border border-border bg-card/40 px-3 py-1.5 text-sm text-cloud/70 hover:text-cloud"
        >
          →
        </Link>
      </div>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}

      {/* Totais */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Totalizador
          tone="receita"
          label="A receber"
          value={fmtBRL(tot.aReceber)}
          icon={<ArrowDownLeft className="size-5 text-teal" />}
        />
        <Totalizador
          tone="receita"
          label="Recebido"
          value={fmtBRL(tot.recebido)}
          icon={<CheckCircle2 className="size-5 text-teal" />}
        />
        <Totalizador
          tone="despesa"
          label="A pagar"
          value={fmtBRL(tot.aPagar)}
          icon={<ArrowUpRight className="size-5 text-rose-300" />}
        />
        <Totalizador
          tone="despesa"
          label="Pago"
          value={fmtBRL(tot.pago)}
          icon={<CheckCircle2 className="size-5 text-rose-300" />}
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <SaldoCard label="Saldo realizado" value={saldoRealizado} />
        <SaldoCard label="Saldo previsto" value={saldoPrevisto} dashed />
      </div>

      {/* Form novo lançamento */}
      <div className="mt-8">
        <NovoLancamentoForm />
      </div>

      {/* Tabela */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-semibold text-cloud">
          Movimentos
        </h2>

        {error ? (
          <p className="mt-6 text-rose-300">Erro: {error.message}</p>
        ) : lancamentos.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <Wallet className="mx-auto size-8 text-teal" />
            <p className="mt-4 text-sm text-cloud/70">
              Nenhum lançamento neste mês ainda.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card/60">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
                <tr>
                  <th className="px-5 py-3 text-left">Data</th>
                  <th className="px-5 py-3 text-left">Descrição</th>
                  <th className="px-5 py-3 text-left">Origem</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Valor</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lancamentos.map((l) => (
                  <tr key={l.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 font-mono tabular text-cloud/70">
                      {new Date(`${l.data_competencia}T00:00:00`).toLocaleDateString("pt-BR")}
                    </td>
                    <td className="px-5 py-3 text-cloud">
                      {l.descricao}
                      {l.ref_pedido && (
                        <Link
                          href={`/app/pedidos/${l.ref_pedido}`}
                          className="ml-2 text-[11px] text-teal hover:underline"
                        >
                          ver pedido
                        </Link>
                      )}
                    </td>
                    <td className="px-5 py-3 text-cloud/60 capitalize">{l.origem}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={l.status} />
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono tabular ${
                        l.tipo === "receita" ? "text-teal" : "text-rose-300"
                      }`}
                    >
                      {l.tipo === "receita" ? "+" : "−"}
                      {fmtBRL(Number(l.valor))}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {l.status === "previsto" && (
                          <form action={pagarLancamentoAction}>
                            <input type="hidden" name="id" value={l.id} />
                            <button
                              type="submit"
                              className="text-xs text-teal hover:underline"
                            >
                              Marcar pago
                            </button>
                          </form>
                        )}
                        {l.origem === "manual" && (
                          <form action={removerLancamentoAction}>
                            <input type="hidden" name="id" value={l.id} />
                            <button
                              type="submit"
                              className="text-cloud/40 hover:text-rose-300"
                              aria-label="Remover"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </form>
                        )}
                      </div>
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

function Totalizador({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone: "receita" | "despesa";
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-5">
      <span className="size-10 rounded-xl bg-muted inline-flex items-center justify-center">
        {icon}
      </span>
      <p
        className={`mt-4 font-mono text-2xl tabular ${
          tone === "receita" ? "text-cloud" : "text-cloud"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs uppercase tracking-widest text-cloud/50">
        {label}
      </p>
    </div>
  );
}

function SaldoCard({
  label,
  value,
  dashed,
}: {
  label: string;
  value: number;
  dashed?: boolean;
}) {
  const positivo = value >= 0;
  return (
    <div
      className={`rounded-2xl border bg-card/40 p-5 ${
        dashed ? "border-dashed border-border" : "border-border"
      }`}
    >
      <p className="text-xs uppercase tracking-widest text-cloud/50">{label}</p>
      <p
        className={`mt-2 font-mono text-3xl tabular ${
          positivo ? "text-teal" : "text-rose-300"
        }`}
      >
        {positivo ? "" : "−"}
        {fmtBRL(Math.abs(value))}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: Lanc["status"] }) {
  const map: Record<Lanc["status"], string> = {
    previsto: "text-amber-300 border-amber-400/40 bg-amber-400/10",
    pago: "text-teal border-teal/40 bg-teal/10",
    cancelado: "text-cloud/40 border-border bg-muted",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${map[status]}`}
    >
      {status}
    </span>
  );
}
