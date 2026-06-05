import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  PackageSearch,
  QrCode,
  Truck,
  XCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { Button } from "@/components/ui/button";
import { fmtBRL } from "@/lib/format";
import {
  cancelarPedidoAction,
  marcarEmSeparacaoAction,
  marcarEntregueAction,
  marcarEnviadoAction,
  simularPagamentoAction,
} from "@/app/actions/pedido";

export const metadata = { title: "Pedido · Bigu" };

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pago",
  em_separacao: "Em separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

const STATUS_TONE: Record<string, string> = {
  aguardando_pagamento: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  pago: "text-teal border-teal/40 bg-teal/10",
  em_separacao: "text-violet border-violet/40 bg-violet/10",
  enviado: "text-violet border-violet/40 bg-violet/10",
  entregue: "text-teal border-teal/40 bg-teal/10",
  cancelado: "text-rose-300 border-rose-500/40 bg-rose-500/10",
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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const { id } = await params;
  const { erro } = await searchParams;
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  const { data: pedido } = await supabase
    .from("pedidos")
    .select(
      "id, numero, status, subtotal, frete, desconto, total, forma_pagamento, status_pagamento, status_frete, comprador_empresa_id, created_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (!pedido) notFound();

  const { data: itensRaw } = await supabase
    .from("pedido_itens")
    .select("id, titulo, qtd, preco_unit, fornecedor_empresa_id")
    .eq("pedido_id", id);
  const itens = (itensRaw ?? []) as ItemRow[];

  // Papel do usuário neste pedido
  const ehComprador = empresa?.id === pedido.comprador_empresa_id;
  const ehFornecedor = empresa
    ? itens.some((i) => i.fornecedor_empresa_id === empresa.id)
    : false;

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
          <div className="mt-2 flex gap-1.5">
            {ehComprador && (
              <span className="inline-flex items-center rounded-full border border-teal/40 bg-teal/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-teal">
                Comprador
              </span>
            )}
            {ehFornecedor && (
              <span className="inline-flex items-center rounded-full border border-magenta/40 bg-magenta/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-magenta">
                Fornecedor
              </span>
            )}
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs uppercase tracking-widest ${
            STATUS_TONE[pedido.status] ?? ""
          }`}
        >
          {STATUS_LABEL[pedido.status] ?? pedido.status}
        </span>
      </div>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}

      {/* Itens agrupados por fornecedor (split de marketplace) */}
      <div className="mt-8 space-y-5">
        {[...fornecedores.entries()].map(([fid, arr], idx) => (
          <div key={fid} className="rounded-2xl border border-border bg-card/60 overflow-hidden">
            <div className="px-5 py-3 bg-ink/40 text-xs uppercase tracking-widest text-cloud/50 flex items-center justify-between">
              <span>Fornecedor {idx + 1}</span>
              {empresa?.id === fid && (
                <span className="rounded-full border border-magenta/40 bg-magenta/10 px-2 py-0.5 text-[10px] text-magenta">
                  você
                </span>
              )}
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
          <Row label="Total" value={fmtBRL(Number(pedido.total))} strong />
        </div>
      </div>

      {/* Ações por papel + status */}
      {ehComprador && pedido.status === "aguardando_pagamento" && (
        <div className="mt-6 rounded-2xl border border-teal/30 bg-teal/5 p-6">
          <div className="flex items-start gap-4">
            <div className="size-20 shrink-0 rounded-xl bg-ink/60 border border-border flex items-center justify-center">
              <QrCode className="size-10 text-teal" />
            </div>
            <div className="flex-1">
              <h3 className="font-display text-lg font-semibold text-cloud">
                Pague com PIX
              </h3>
              <p className="mt-1 text-sm text-cloud/70">
                Integração com gateway + split por fornecedor é a próxima fase.
                Por enquanto você pode simular a confirmação do pagamento.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <form action={simularPagamentoAction}>
                  <input type="hidden" name="pedido_id" value={pedido.id} />
                  <Button type="submit">
                    <CheckCircle2 />
                    Simular pagamento confirmado
                  </Button>
                </form>
                <form action={cancelarPedidoAction}>
                  <input type="hidden" name="pedido_id" value={pedido.id} />
                  <Button type="submit" variant="outline">
                    <XCircle />
                    Cancelar pedido
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {ehFornecedor && pedido.status === "pago" && (
        <FornecedorAction
          pedidoId={pedido.id}
          icon={<PackageSearch className="size-10 text-violet" />}
          titulo="Separar mercadoria"
          descricao="Confirme que você começou a separar os itens para envio."
          action={marcarEmSeparacaoAction}
          label="Marcar em separação"
        />
      )}

      {ehFornecedor && pedido.status === "em_separacao" && (
        <FornecedorAction
          pedidoId={pedido.id}
          icon={<Truck className="size-10 text-violet" />}
          titulo="Despachar pedido"
          descricao="Confirme a postagem para o comprador acompanhar o frete."
          action={marcarEnviadoAction}
          label="Marcar como enviado"
        />
      )}

      {ehComprador && pedido.status === "enviado" && (
        <div className="mt-6 rounded-2xl border border-teal/30 bg-teal/5 p-6 flex items-start gap-4">
          <div className="size-20 shrink-0 rounded-xl bg-ink/60 border border-border flex items-center justify-center">
            <PackageCheck className="size-10 text-teal" />
          </div>
          <div className="flex-1">
            <h3 className="font-display text-lg font-semibold text-cloud">
              Recebeu a mercadoria?
            </h3>
            <p className="mt-1 text-sm text-cloud/70">
              Confirme o recebimento para encerrar o pedido.
            </p>
            <form action={marcarEntregueAction} className="mt-4">
              <input type="hidden" name="pedido_id" value={pedido.id} />
              <Button type="submit">
                <PackageCheck />
                Confirmar recebimento
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function FornecedorAction({
  pedidoId,
  icon,
  titulo,
  descricao,
  action,
  label,
}: {
  pedidoId: string;
  icon: React.ReactNode;
  titulo: string;
  descricao: string;
  action: (formData: FormData) => Promise<void>;
  label: string;
}) {
  return (
    <div className="mt-6 rounded-2xl border border-violet/30 bg-violet/5 p-6 flex items-start gap-4">
      <div className="size-20 shrink-0 rounded-xl bg-ink/60 border border-border flex items-center justify-center">
        {icon}
      </div>
      <div className="flex-1">
        <h3 className="font-display text-lg font-semibold text-cloud">{titulo}</h3>
        <p className="mt-1 text-sm text-cloud/70">{descricao}</p>
        <form action={action} className="mt-4">
          <input type="hidden" name="pedido_id" value={pedidoId} />
          <Button type="submit">{label}</Button>
        </form>
      </div>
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
