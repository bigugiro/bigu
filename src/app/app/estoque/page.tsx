import Link from "next/link";
import { Plus, Boxes } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Estoque · Bigu" };

const STATUS_TONE: Record<string, string> = {
  rascunho: "text-cloud/60 border-cloud/20 bg-cloud/5",
  ativo: "text-teal border-teal/40 bg-teal/10",
  inativo: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  arquivado: "text-rose-300 border-rose-500/40 bg-rose-500/10",
};

function fmtBRL(n: number | null) {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(n);
}

export default async function EstoquePage() {
  const supabase = await createClient();
  const { data: produtos, error } = await supabase
    .from("produtos")
    .select("id, sku, titulo, status, preco_tabela, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return (
      <div className="text-rose-300">Erro ao carregar produtos: {error.message}</div>
    );
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cloud/50">Catálogo</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            Estoque
          </h1>
          <p className="mt-1 text-sm text-cloud/70">
            Cadastre seus produtos. Grades, mídias e movimentações chegam em breve.
          </p>
        </div>
        <Link href="/app/estoque/novo">
          <Button>
            <Plus />
            Novo produto
          </Button>
        </Link>
      </div>

      {!produtos || produtos.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card/60">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-xs uppercase tracking-widest text-cloud/50 bg-ink/40">
              <tr>
                <th className="px-5 py-3 text-left">SKU</th>
                <th className="px-5 py-3 text-left">Título</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-right">Preço tabela</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {produtos.map((p: {
                id: string;
                sku: string;
                titulo: string;
                status: string;
                preco_tabela: number | null;
              }) => (
                <tr
                  key={p.id}
                  className="cursor-pointer hover:bg-muted/40"
                  onClick={undefined}
                >
                  <td className="px-5 py-3 font-mono text-cloud/70">
                    <Link href={`/app/estoque/${p.id}`} className="block">
                      {p.sku}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-cloud">
                    <Link href={`/app/estoque/${p.id}`} className="block hover:text-teal">
                      {p.titulo}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                        STATUS_TONE[p.status] ?? STATUS_TONE.rascunho
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                    {fmtBRL(p.preco_tabela)}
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

function EmptyState() {
  return (
    <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted">
        <Boxes className="size-6 text-teal" />
      </div>
      <h2 className="font-display mt-5 text-xl font-semibold text-cloud">
        Nenhum produto cadastrado
      </h2>
      <p className="mt-2 text-sm text-cloud/70 max-w-sm mx-auto">
        Comece cadastrando seus primeiros produtos. Importação em massa via
        planilha chega na próxima entrega.
      </p>
      <div className="mt-6 flex justify-center">
        <Link href="/app/estoque/novo">
          <Button>
            <Plus />
            Cadastrar primeiro produto
          </Button>
        </Link>
      </div>
    </div>
  );
}
