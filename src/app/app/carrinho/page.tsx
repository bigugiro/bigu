import Link from "next/link";
import { ShoppingCart, Trash2 } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { Button } from "@/components/ui/button";
import { fmtBRL } from "@/lib/format";
import { finalizarPedidoAction, removerItemAction } from "@/app/actions/carrinho";

export const metadata = { title: "Carrinho · Bigu" };

interface ItemRow {
  id: string;
  qtd: number;
  preco_unit: number;
  anuncios: { titulo: string } | { titulo: string }[] | null;
}

export default async function CarrinhoPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const supabase = await createClient();
  const empresa = await getEmpresaAtiva();

  const { data: carrinho } = await supabase
    .from("carrinhos")
    .select("id")
    .eq("comprador_empresa_id", empresa?.id ?? "")
    .eq("status", "aberto")
    .maybeSingle();

  let itens: ItemRow[] = [];
  if (carrinho?.id) {
    const { data } = await supabase
      .from("carrinho_itens")
      .select("id, qtd, preco_unit, anuncios:anuncio_id(titulo)")
      .eq("carrinho_id", carrinho.id)
      .order("created_at", { ascending: true });
    itens = (data ?? []) as ItemRow[];
  }

  const subtotal = itens.reduce((acc, i) => acc + i.qtd * Number(i.preco_unit), 0);

  function tituloDe(i: ItemRow) {
    const rel = i.anuncios;
    const o = Array.isArray(rel) ? rel[0] : rel;
    return o?.titulo ?? "Anúncio";
  }

  return (
    <div className="max-w-3xl">
      <p className="text-xs uppercase tracking-widest text-cloud/50">Compra</p>
      <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
        Carrinho
      </h1>

      {erro && (
        <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
          {erro}
        </div>
      )}

      {itens.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <ShoppingCart className="mx-auto size-8 text-teal" />
          <h2 className="font-display mt-4 text-xl font-semibold text-cloud">
            Seu carrinho está vazio
          </h2>
          <p className="mt-2 text-sm text-cloud/70">
            Explore o mercado e adicione ofertas de outros fornecedores.
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/app/mercado">
              <Button>Ir ao mercado</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card/60">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-cloud/50 bg-ink/40">
                <tr>
                  <th className="px-5 py-3 text-left">Item</th>
                  <th className="px-5 py-3 text-right">Qtd</th>
                  <th className="px-5 py-3 text-right">Unit.</th>
                  <th className="px-5 py-3 text-right">Subtotal</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {itens.map((i) => (
                  <tr key={i.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 text-cloud">{tituloDe(i)}</td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                      {i.qtd}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                      {fmtBRL(Number(i.preco_unit))}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                      {fmtBRL(i.qtd * Number(i.preco_unit))}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <form action={removerItemAction}>
                        <input type="hidden" name="item_id" value={i.id} />
                        <button
                          type="submit"
                          className="text-cloud/40 hover:text-rose-300"
                          aria-label="Remover"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col items-end gap-4">
            <div className="flex items-center gap-8">
              <span className="text-sm text-cloud/60">Subtotal</span>
              <span className="font-mono text-2xl tabular text-cloud">
                {fmtBRL(subtotal)}
              </span>
            </div>
            <p className="text-xs text-cloud/50">
              Frete calculado na próxima fase. Pagamento via PIX.
            </p>
            <form action={finalizarPedidoAction}>
              <input type="hidden" name="carrinho_id" value={carrinho?.id ?? ""} />
              <Button type="submit" size="lg">
                Finalizar pedido
              </Button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
