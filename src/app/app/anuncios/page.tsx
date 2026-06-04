import Link from "next/link";
import { Plus, Tag } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  publicarAnuncioAction,
  pausarAnuncioAction,
} from "@/app/actions/anuncio";

export const metadata = { title: "Anúncios · Bigu" };

const STATUS_TONE: Record<string, string> = {
  rascunho: "text-cloud/60 border-cloud/20 bg-cloud/5",
  ativo: "text-teal border-teal/40 bg-teal/10",
  pausado: "text-amber-300 border-amber-400/40 bg-amber-400/10",
  esgotado: "text-violet border-violet/40 bg-violet/10",
  arquivado: "text-rose-300 border-rose-500/40 bg-rose-500/10",
};

function fmtBRL(n: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(n);
}

export default async function AnunciosPage() {
  const supabase = await createClient();
  const { data: anuncios, error } = await supabase
    .from("anuncios")
    .select(
      "id, titulo, tipo, preco, qtd_disponivel, status, motivo, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return <div className="text-rose-300">Erro: {error.message}</div>;
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cloud/50">Marketplace</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            Anúncios
          </h1>
          <p className="mt-1 text-sm text-cloud/70">
            Coloque seu estoque parado para girar. Avulsa, kit, lote ou combo.
          </p>
        </div>
        <Link href="/app/anuncios/novo">
          <Button>
            <Plus />
            Novo anúncio
          </Button>
        </Link>
      </div>

      {!anuncios || anuncios.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted">
            <Tag className="size-6 text-magenta" />
          </div>
          <h2 className="font-display mt-5 text-xl font-semibold text-cloud">
            Nenhum anúncio
          </h2>
          <p className="mt-2 text-sm text-cloud/70 max-w-sm mx-auto">
            Crie seu primeiro anúncio a partir de um produto cadastrado.
          </p>
          <div className="mt-6 flex justify-center">
            <Link href="/app/anuncios/novo">
              <Button>
                <Plus />
                Criar primeiro anúncio
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card/60">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-widest text-cloud/50 bg-ink/40">
              <tr>
                <th className="px-5 py-3 text-left">Título</th>
                <th className="px-5 py-3 text-left">Tipo</th>
                <th className="px-5 py-3 text-left">Motivo</th>
                <th className="px-5 py-3 text-right">Preço</th>
                <th className="px-5 py-3 text-right">Disponível</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {anuncios.map((a: {
                id: string;
                titulo: string;
                tipo: string;
                preco: number;
                qtd_disponivel: number;
                status: string;
                motivo: string | null;
              }) => (
                <tr key={a.id} className="hover:bg-muted/40">
                  <td className="px-5 py-3 text-cloud">{a.titulo}</td>
                  <td className="px-5 py-3 text-cloud/70">{a.tipo}</td>
                  <td className="px-5 py-3 text-cloud/60">{a.motivo ?? "—"}</td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                    {fmtBRL(a.preco)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                    {a.qtd_disponivel}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-widest ${
                        STATUS_TONE[a.status] ?? STATUS_TONE.rascunho
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {a.status === "rascunho" || a.status === "pausado" ? (
                      <form action={publicarAnuncioAction}>
                        <input type="hidden" name="anuncio_id" value={a.id} />
                        <button
                          type="submit"
                          className="text-xs font-medium text-teal hover:underline"
                        >
                          Publicar
                        </button>
                      </form>
                    ) : a.status === "ativo" ? (
                      <form action={pausarAnuncioAction}>
                        <input type="hidden" name="anuncio_id" value={a.id} />
                        <button
                          type="submit"
                          className="text-xs font-medium text-amber-300 hover:underline"
                        >
                          Pausar
                        </button>
                      </form>
                    ) : null}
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
