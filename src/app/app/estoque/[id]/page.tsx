import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Layers } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { NovaGradeForm } from "./NovaGradeForm";

export const metadata = { title: "Produto · Bigu" };

function fmtBRL(n: number | null) {
  if (n == null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

interface GradeRow {
  id: string;
  cor: string | null;
  tamanho: string | null;
  codigo_barras: string | null;
}
interface EstoqueRow {
  grade_id: string;
  saldo: number;
  reservado: number;
}

export default async function ProdutoDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: produto } = await supabase
    .from("produtos")
    .select("id, sku, titulo, descricao, status, preco_custo, preco_tabela, genero")
    .eq("id", id)
    .maybeSingle();
  if (!produto) notFound();

  const { data: gradesRaw } = await supabase
    .from("grades")
    .select("id, cor, tamanho, codigo_barras")
    .eq("produto_id", id)
    .order("cor")
    .order("tamanho");
  const grades = (gradesRaw ?? []) as GradeRow[];

  const gradeIds = grades.map((g) => g.id);
  let estoqueByGrade: Record<string, { saldo: number; reservado: number }> = {};
  if (gradeIds.length > 0) {
    const { data: estoqueRaw } = await supabase
      .from("estoque")
      .select("grade_id, saldo, reservado")
      .in("grade_id", gradeIds);
    estoqueByGrade = Object.fromEntries(
      ((estoqueRaw ?? []) as EstoqueRow[]).map((e) => [
        e.grade_id,
        { saldo: e.saldo, reservado: e.reservado },
      ]),
    );
  }

  return (
    <div className="max-w-4xl">
      <Link href="/app/estoque" className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud">
        <ArrowLeft className="size-4" />
        Voltar ao estoque
      </Link>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-cloud/50">{produto.sku}</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            {produto.titulo}
          </h1>
          {produto.descricao && (
            <p className="mt-2 max-w-2xl text-sm text-cloud/70">{produto.descricao}</p>
          )}
        </div>
        <span className="inline-flex items-center rounded-full border border-border bg-card/60 px-3 py-1 text-[10px] uppercase tracking-widest text-cloud/70">
          {produto.status}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4 max-w-xl">
        <Stat label="Custo" value={fmtBRL(produto.preco_custo)} />
        <Stat label="Tabela" value={fmtBRL(produto.preco_tabela)} />
        <Stat
          label="Gênero"
          value={produto.genero ? String(produto.genero) : "—"}
        />
      </div>

      <section className="mt-12">
        <div className="flex items-center gap-2">
          <Layers className="size-4 text-teal" />
          <h2 className="font-display text-xl font-semibold text-cloud">
            Grades & estoque
          </h2>
        </div>

        {grades.length === 0 ? (
          <p className="mt-4 text-sm text-cloud/60">
            Nenhuma grade ainda. Adicione cor/tamanho abaixo.
          </p>
        ) : (
          <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card/60">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-cloud/50 bg-ink/40">
                <tr>
                  <th className="px-5 py-3 text-left">Cor</th>
                  <th className="px-5 py-3 text-left">Tamanho</th>
                  <th className="px-5 py-3 text-left">Código de barras</th>
                  <th className="px-5 py-3 text-right">Saldo</th>
                  <th className="px-5 py-3 text-right">Reservado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {grades.map((g) => {
                  const e = estoqueByGrade[g.id];
                  return (
                    <tr key={g.id} className="hover:bg-muted/40">
                      <td className="px-5 py-3 text-cloud">{g.cor ?? "—"}</td>
                      <td className="px-5 py-3 text-cloud">{g.tamanho ?? "—"}</td>
                      <td className="px-5 py-3 font-mono text-cloud/60">
                        {g.codigo_barras ?? "—"}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular text-cloud">
                        {e?.saldo ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right font-mono tabular text-cloud/60">
                        {e?.reservado ?? 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-8 rounded-2xl border border-border bg-card/40 p-6">
          <h3 className="font-display text-lg font-semibold text-cloud">
            Adicionar grade
          </h3>
          <NovaGradeForm produtoId={produto.id} />
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/40 p-4">
      <p className="text-[10px] uppercase tracking-widest text-cloud/50">{label}</p>
      <p className="mt-1 font-mono text-base tabular text-cloud">{value}</p>
    </div>
  );
}
