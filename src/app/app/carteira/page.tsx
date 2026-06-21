import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  PiggyBank,
  XCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { fmtBRL } from "@/lib/format";
import { cancelarSaqueAction } from "@/app/actions/carteira";
import { ChavePixForm } from "./ChavePixForm";
import { SacarForm } from "./SacarForm";

export const metadata = { title: "Carteira · Bigu" };

interface Trans {
  id: string;
  tipo: "credito" | "debito";
  categoria: string;
  status: "pendente" | "concluida" | "falhou" | "cancelada";
  valor: number;
  descricao: string;
  ref_pedido: string | null;
  created_at: string;
}

export default async function CarteiraPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  // garante carteira (idempotente)
  if (empresa) {
    await supabase
      .from("carteiras")
      .upsert(
        { empresa_id: empresa.id },
        { onConflict: "empresa_id", ignoreDuplicates: true },
      );
  }

  const { data: carteira } = await supabase
    .from("carteiras")
    .select("saldo, pix_chave, pix_tipo")
    .eq("empresa_id", empresa?.id ?? "")
    .maybeSingle();

  const { data: tx } = await supabase
    .from("transacoes_carteira")
    .select(
      "id, tipo, categoria, status, valor, descricao, ref_pedido, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(100);
  const transacoes = (tx ?? []) as Trans[];
  const pendentes = transacoes.filter((t) => t.status === "pendente");

  const saldo = Number(carteira?.saldo ?? 0);
  const pixOk = !!carteira?.pix_chave;

  return (
    <div className="max-w-5xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Gestão</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Carteira Bigugiro
      </h1>
      <p className="mt-1 text-sm text-cloud/70">
        Saldo creditado a cada venda entregue. Saque via PIX (stub — integração
        com BaaS na sequência).
      </p>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {/* Saldo */}
        <div className="rounded-2xl border border-teal/30 bg-teal/5 p-6 lg:col-span-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-teal">
            <PiggyBank className="size-4" />
            Saldo disponível
          </div>
          <p className="mt-3 font-mono text-5xl tabular text-cloud">
            {fmtBRL(saldo)}
          </p>
          {pendentes.length > 0 && (
            <p className="mt-2 text-xs text-cloud/60">
              {pendentes.length} saque{pendentes.length > 1 ? "s" : ""} pendente
              {pendentes.length > 1 ? "s" : ""} já debitado{pendentes.length > 1 ? "s" : ""} do saldo.
            </p>
          )}
        </div>

        {/* Chave PIX */}
        <div className="rounded-2xl border border-border bg-card/60 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cloud/50">
            <Banknote className="size-4 text-magenta" />
            Chave PIX
          </div>
          {pixOk ? (
            <>
              <p className="mt-3 font-mono text-base text-cloud break-all">
                {carteira?.pix_chave}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-widest text-cloud/40">
                {carteira?.pix_tipo}
              </p>
              <div className="mt-3">
                <ChavePixForm
                  defaultChave={carteira?.pix_chave ?? ""}
                  defaultTipo={carteira?.pix_tipo ?? "cpf"}
                />
              </div>
            </>
          ) : (
            <ChavePixForm defaultChave="" defaultTipo="cpf" />
          )}
        </div>
      </div>

      {/* Saque */}
      <div className="mt-8 rounded-2xl border border-border bg-card/60 p-5">
        <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-cloud/70">
          Sacar via PIX
        </h2>
        <p className="mt-1 text-xs text-cloud/50">
          O saque entra como pendente até o parceiro BaaS confirmar.
        </p>
        <div className="mt-4">
          <SacarForm saldo={saldo} pixOk={pixOk} />
        </div>
      </div>

      {/* Extrato */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-semibold text-cloud">
          Extrato
        </h2>
        {transacoes.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <PiggyBank className="mx-auto size-8 text-teal" />
            <p className="mt-4 text-sm text-cloud/70">
              Nenhum movimento ainda. Vendas entregues caem aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card/60">
            <table className="w-full text-sm">
              <thead className="bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
                <tr>
                  <th className="px-5 py-3 text-left">Data</th>
                  <th className="px-5 py-3 text-left">Movimento</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Valor</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transacoes.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 font-mono tabular text-cloud/70">
                      {new Date(t.created_at).toLocaleString("pt-BR")}
                    </td>
                    <td className="px-5 py-3 text-cloud">
                      <div className="flex items-center gap-2">
                        {t.tipo === "credito" ? (
                          <ArrowDownLeft className="size-4 text-teal" />
                        ) : (
                          <ArrowUpRight className="size-4 text-rose-300" />
                        )}
                        <span>{t.descricao}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] uppercase tracking-widest text-cloud/40">
                        {t.categoria}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono tabular ${
                        t.tipo === "credito" ? "text-teal" : "text-rose-300"
                      }`}
                    >
                      {t.tipo === "credito" ? "+" : "−"}
                      {fmtBRL(Number(t.valor))}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {t.status === "pendente" && t.categoria === "saque" && (
                        <form action={cancelarSaqueAction}>
                          <input type="hidden" name="id" value={t.id} />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1 text-xs text-cloud/50 hover:text-rose-300"
                          >
                            <XCircle className="size-3.5" />
                            Cancelar
                          </button>
                        </form>
                      )}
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

function StatusBadge({ status }: { status: Trans["status"] }) {
  const map: Record<Trans["status"], string> = {
    pendente: "text-amber-300 border-amber-400/40 bg-amber-400/10",
    concluida: "text-teal border-teal/40 bg-teal/10",
    falhou: "text-rose-300 border-rose-500/40 bg-rose-500/10",
    cancelada: "text-cloud/50 border-border bg-muted",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${map[status]}`}
    >
      {status}
    </span>
  );
}
