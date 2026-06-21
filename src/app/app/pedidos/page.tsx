import Link from "next/link";
import { ArrowRight, Receipt } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { fmtBRL } from "@/lib/format";

export const metadata = { title: "Pedidos · Bigu" };

const STATUS_TONE: Record<string, string> = {
  aguardando_pagamento: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  pago: "text-teal border-teal/40 bg-teal/10",
  em_separacao: "text-violet border-violet/40 bg-violet/10",
  enviado: "text-violet border-violet/40 bg-violet/10",
  entregue: "text-teal border-teal/40 bg-teal/10",
  cancelado: "text-rose-300 border-rose-500/40 bg-rose-500/10",
};

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pago",
  em_separacao: "Em separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export default async function PedidosPage() {
  const supabase = await createClient();
  const { data: pedidos, error } = await supabase
    .from("pedidos")
    .select("id, numero, status, total, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="max-w-4xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Comercial</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Pedidos
      </h1>
      <p className="mt-1 text-sm text-cloud/70">
        Seus pedidos de compra e vendas onde você é fornecedor.
      </p>

      {error ? (
        <p className="mt-8 text-rose-300">Erro: {error.message}</p>
      ) : !pedidos || pedidos.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Receipt className="mx-auto size-8 text-teal" />
          <h2 className="font-display mt-4 text-xl font-semibold text-cloud">
            Nenhum pedido ainda
          </h2>
          <p className="mt-2 text-sm text-cloud/70">
            Finalize uma compra no mercado para criar seu primeiro pedido.
          </p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card/60">
          <table className="w-full min-w-[420px] text-sm">
            <thead className="text-xs uppercase tracking-widest text-cloud/50 bg-ink/40">
              <tr>
                <th className="px-5 py-3 text-left">Número</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-right">Total</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pedidos.map((p: {
                id: string;
                numero: string;
                status: string;
                total: number;
              }) => (
                <tr key={p.id} className="hover:bg-muted/40">
                  <td className="px-5 py-3 font-mono text-cloud">{p.numero}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                        STATUS_TONE[p.status] ?? ""
                      }`}
                    >
                      {STATUS_LABEL[p.status] ?? p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                    {fmtBRL(Number(p.total))}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/app/pedidos/${p.id}`}
                      className="inline-flex items-center gap-1 text-xs text-teal hover:underline"
                    >
                      Detalhes <ArrowRight className="size-3.5" />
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
