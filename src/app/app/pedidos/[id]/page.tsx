import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, QrCode } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { fmtBRL } from "@/lib/format";

export const metadata = { title: "Pedido · Bigu" };

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pago",
  em_separacao: "Em separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

interface ItemRow {
  id: string;
  titulo: string;
  qtd: number;
  preco_unit: number;
  fornecedor_empresa_id: string;
}

export default async function PedidoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: pedido } = await supabase
    .from("pedidos")
    .select(
      "id, numero, status, subtotal, frete, desconto, total, forma_pagamento, status_pagamento, status_frete, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!pedido) notFound();

  const { data: itensRaw } = await supabase
    .from("pedido_itens")
    .select("id, titulo, qtd, preco_unit, fornecedor_empresa_id")
    .eq("pedido_id", id);
  const itens = (itensRaw ?? []) as ItemRow[];

  // Agrupa por fornecedor (split)
  const fornecedores = new Map<string, ItemRow[]>();
  for (const it of itens) {
    const arr = fornecedores.get(it.fornecedor_empresa_id) ?? [];
    arr.push(it);
    fornecedores.set(it.fornecedor_empresa_id, arr);
  }

  return (
    <div className="max-w-3xl">
      <Link
        href="/app/pedidos"
        className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud"
      >
        <ArrowLeft className="size-4" />
        Voltar aos pedidos
      </Link>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cloud/50">Pedido</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            {pedido.numero}
          </h1>
        </div>
        <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs uppercase tracking-widest text-amber-300">
          {STATUS_LABEL[pedido.status] ?? pedido.status}
        </span>
      </div>

      {/* Itens agrupados por fornecedor (split de marketplace) */}
      <div className="mt-8 space-y-5">
        {[...fornecedores.entries()].map(([fid, arr], idx) => (
          <div key={fid} className="rounded-2xl border border-border bg-card/60 overflow-hidden">
            <div className="px-5 py-3 bg-ink/40 text-xs uppercase tracking-widest text-cloud/50">
              Fornecedor {idx + 1}
            </div>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {arr.map((it) => (
                  <tr key={it.id}>
                    <td className="px-5 py-3 text-cloud">{it.titulo}</td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/70">
                      {it.qtd} × {fmtBRL(Number(it.preco_unit))}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                      {fmtBRL(it.qtd * Number(it.preco_unit))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>

      {/* Totais */}
      <div className="mt-6 rounded-2xl border border-border bg-card/40 p-5">
        <Row label="Subtotal" value={fmtBRL(Number(pedido.subtotal))} />
        <Row label="Frete" value={fmtBRL(Number(pedido.frete))} />
        <Row label="Desconto" value={fmtBRL(Number(pedido.desconto))} />
        <div className="mt-3 pt-3 border-t border-border">
          <Row
            label="Total"
            value={fmtBRL(Number(pedido.total))}
            strong
          />
        </div>
      </div>

      {/* Pagamento PIX (placeholder — gateway na Fase 3.x) */}
      {pedido.status === "aguardando_pagamento" && (
        <div className="mt-6 rounded-2xl border border-teal/30 bg-teal/5 p-6 flex items-start gap-4">
          <div className="size-20 shrink-0 rounded-xl bg-ink/60 border border-border flex items-center justify-center">
            <QrCode className="size-10 text-teal" />
          </div>
          <div>
            <h3 className="font-display text-lg font-semibold text-cloud">
              Pague com PIX
            </h3>
            <p className="mt-1 text-sm text-cloud/70">
              A integração com o gateway (PIX + split automático por fornecedor)
              entra na próxima etapa. Por enquanto, o pedido fica registrado como
              aguardando pagamento.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className={strong ? "text-cloud font-medium" : "text-sm text-cloud/60"}>
        {label}
      </span>
      <span
        className={`font-mono tabular ${strong ? "text-xl text-cloud" : "text-sm text-cloud/80"}`}
      >
        {value}
      </span>
    </div>
  );
}
