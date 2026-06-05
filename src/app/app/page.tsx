import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  Gauge,
  Plus,
  Sparkles,
  Store,
  Tag,
  Wand2,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { getEmpresaAtiva } from "@/lib/empresa";
import { Button } from "@/components/ui/button";
import { fmtBRL } from "@/lib/format";

export default async function AppHome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const empresa = await getEmpresaAtiva();

  const nome =
    (user?.user_metadata?.nome as string | undefined) ??
    user?.email?.split("@")[0] ??
    "por aí";

  // Métricas (RLS já escopa para a empresa do usuário)
  const [
    { count: nProdutos },
    { count: nAnunciosAtivos },
    { data: estoqueRows },
    { count: nEncalhe },
  ] = await Promise.all([
    supabase.from("produtos").select("*", { count: "exact", head: true }),
    supabase
      .from("anuncios")
      .select("*", { count: "exact", head: true })
      .eq("status", "ativo"),
    supabase.from("estoque").select("saldo").limit(5000),
    supabase
      .from("indice_liquidez")
      .select("*", { count: "exact", head: true })
      .eq("zona", "encalhe"),
  ]);

  const saldoTotal = (estoqueRows ?? []).reduce(
    (acc: number, r: { saldo: number }) => acc + (r.saldo ?? 0),
    0,
  );

  // Anúncios recentes
  const { data: recentes } = await supabase
    .from("anuncios")
    .select("id, titulo, preco, status, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  // Recomendações
  const { data: recsRaw } = await supabase.rpc("recomendacoes_para_empresa");
  const recs = (recsRaw ?? []) as Array<{
    anuncio_id: string;
    titulo: string;
    preco: number;
    desconto_pct: number;
    fornecedor_nome: string | null;
    motivo: string;
  }>;

  const semDados = (nProdutos ?? 0) === 0;

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cloud/50">
        <Sparkles className="size-3.5 text-teal" />
        {empresa?.nome_fantasia ?? empresa?.razao_social ?? "Bem-vindo"}
      </div>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight text-cloud">
        Oi, {nome.split(" ")[0]}.
      </h1>
      <p className="mt-3 text-cloud/70 max-w-xl">
        {semDados
          ? "Sua conta está pronta. Comece cadastrando produtos e publicando anúncios para girar seu estoque."
          : "Resumo da sua operação. Continue cadastrando estoque e publicando ofertas."}
      </p>

      {/* Métricas */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Boxes className="size-5 text-teal" />}
          label="Produtos"
          value={String(nProdutos ?? 0)}
          href="/app/estoque"
        />
        <StatCard
          icon={<Tag className="size-5 text-magenta" />}
          label="Anúncios ativos"
          value={String(nAnunciosAtivos ?? 0)}
          href="/app/anuncios"
        />
        <StatCard
          icon={<Gauge className="size-5 text-violet" />}
          label="Peças em estoque"
          value={saldoTotal.toLocaleString("pt-BR")}
          href="/app/estoque"
        />
        <StatCard
          icon={<AlertTriangle className="size-5 text-rose-300" />}
          label="Em encalhe"
          value={String(nEncalhe ?? 0)}
          href="/app/liquidez"
        />
      </div>

      {/* Ações rápidas */}
      <div className="mt-10">
        <h2 className="font-display text-lg font-semibold text-cloud">Ações rápidas</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <ActionCard
            icon={<Plus className="size-5" />}
            title="Cadastrar produto"
            body="SKU, grades e saldo inicial."
            href="/app/estoque/novo"
          />
          <ActionCard
            icon={<Tag className="size-5" />}
            title="Criar anúncio"
            body="Avulsa, kit, lote ou combo."
            href="/app/anuncios/novo"
          />
          <ActionCard
            icon={<Store className="size-5" />}
            title="Ver catálogo público"
            body="Como o comprador vê as ofertas."
            href="/catalogo"
          />
        </div>
      </div>

      {/* Recomendações */}
      {recs.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wand2 className="size-4 text-magenta" />
              <h2 className="font-display text-lg font-semibold text-cloud">
                Recomendados para você
              </h2>
            </div>
            <Link
              href="/app/mercado"
              className="inline-flex items-center gap-1 text-sm text-teal hover:underline"
            >
              Ver mercado <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((r) => {
              const precoFinal =
                Number(r.preco) * (1 - Number(r.desconto_pct ?? 0) / 100);
              return (
                <div
                  key={r.anuncio_id}
                  className="rounded-2xl border border-border bg-card/60 p-4"
                >
                  <p className="text-[10px] uppercase tracking-widest text-magenta">
                    {r.motivo}
                  </p>
                  <p className="mt-1 text-sm font-medium text-cloud truncate">
                    {r.titulo}
                  </p>
                  <p className="mt-0.5 text-xs text-cloud/50 truncate">
                    {r.fornecedor_nome ?? "Fornecedor"}
                  </p>
                  <p className="mt-3 font-mono text-lg tabular text-cloud">
                    {fmtBRL(precoFinal)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recentes */}
      {recentes && recentes.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-cloud">
              Anúncios recentes
            </h2>
            <Link
              href="/app/anuncios"
              className="inline-flex items-center gap-1 text-sm text-teal hover:underline"
            >
              Ver todos <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card/60">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {recentes.map((a: {
                  id: string;
                  titulo: string;
                  preco: number;
                  status: string;
                }) => (
                  <tr key={a.id} className="hover:bg-muted/40">
                    <td className="px-5 py-3 text-cloud">{a.titulo}</td>
                    <td className="px-5 py-3 text-cloud/60">{a.status}</td>
                    <td className="px-5 py-3 text-right font-mono tabular text-cloud/80">
                      {fmtBRL(a.preco)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {semDados && (
        <div className="mt-10 flex justify-center sm:justify-start">
          <Link href="/app/estoque/novo">
            <Button size="lg">
              <Plus />
              Cadastrar primeiro produto
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-border bg-card/60 p-5 hover:border-teal/40 transition-colors"
    >
      <div className="flex items-center justify-between">
        <span className="size-10 rounded-xl bg-muted flex items-center justify-center">
          {icon}
        </span>
        <ArrowRight className="size-4 text-cloud/30" />
      </div>
      <p className="mt-4 font-mono text-3xl tabular text-cloud">{value}</p>
      <p className="mt-1 text-xs uppercase tracking-widest text-cloud/50">{label}</p>
    </Link>
  );
}

function ActionCard({
  icon,
  title,
  body,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-border bg-card/40 p-5 hover:border-teal/40 hover:bg-card/70 transition-colors"
    >
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-muted text-teal">
        {icon}
      </span>
      <h3 className="font-display mt-4 text-base font-semibold text-cloud group-hover:text-teal transition-colors">
        {title}
      </h3>
      <p className="mt-1 text-sm text-cloud/70">{body}</p>
    </Link>
  );
}
