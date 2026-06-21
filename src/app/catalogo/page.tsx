import Link from "next/link";
import { ArrowRight, Filter, MapPin, Search, Store } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { fmtBRL, MOTIVO_LABEL, TIPO_LABEL } from "@/lib/format";

export const metadata = {
  title: "Catálogo — oportunidades de giro · Bigu",
  description:
    "Explore anúncios de estoque parado de atacadistas da moda: ponta de grade, sobra de coleção e excesso com preço de oportunidade.",
};

const UFS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB",
  "PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO",
];

interface AnuncioPublico {
  id: string;
  tipo: string;
  titulo: string;
  descricao: string | null;
  preco: number;
  desconto_pct: number | null;
  qtd_minima: number;
  qtd_disponivel: number;
  motivo: string | null;
  destaque: boolean;
  capa_url: string | null;
  fornecedor_nome: string | null;
  fornecedor_cidade: string | null;
  fornecedor_uf: string | null;
}

export default async function CatalogoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; uf?: string; motivo?: string }>;
}) {
  const { q, uf, motivo } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("anuncios_publicos")
    .select(
      "id, tipo, titulo, descricao, preco, desconto_pct, qtd_minima, qtd_disponivel, motivo, destaque, capa_url, fornecedor_nome, fornecedor_cidade, fornecedor_uf",
    )
    .order("destaque", { ascending: false })
    .order("publicado_em", { ascending: false })
    .limit(60);

  if (q) query = query.ilike("titulo", `%${q}%`);
  if (uf) query = query.eq("fornecedor_uf", uf);
  if (motivo) query = query.eq("motivo", motivo);

  const { data, error } = await query;
  const anuncios = (data ?? []) as AnuncioPublico[];

  return (
    <div className="reef-bg flex-1">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-ink/70 border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="Bigugiro">
            <Logo size="md" withWordmark />
          </Link>
          <nav className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex">Entrar</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">
                <span className="hidden sm:inline">Criar conta</span>
                <span className="sm:hidden">Cadastrar</span>
                <ArrowRight />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pt-12 pb-6">
        <p className="text-xs uppercase tracking-widest text-cloud/50">Marketplace</p>
        <h1 className="font-display mt-2 text-4xl sm:text-5xl font-semibold tracking-tight text-cloud">
          Oportunidades de giro
        </h1>
        <p className="mt-3 max-w-2xl text-cloud/75">
          Estoque parado de atacadistas verificados, com preço de oportunidade.
          Crie sua conta para negociar e fechar pedidos.
        </p>

        {/* Filtros */}
        <form className="mt-8 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]" action="/catalogo">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-cloud/40" />
            <input
              name="q"
              defaultValue={q ?? ""}
              placeholder="Buscar por título..."
              className="h-11 w-full rounded-lg border border-border bg-card/40 pl-10 pr-3 text-sm text-cloud placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <select
            name="uf"
            defaultValue={uf ?? ""}
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">UF (todas)</option>
            {UFS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
          <select
            name="motivo"
            defaultValue={motivo ?? ""}
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Motivo (todos)</option>
            {Object.entries(MOTIVO_LABEL).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <Button type="submit" variant="outline" className="h-11">
            <Filter />
            Filtrar
          </Button>
        </form>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        {error ? (
          <p className="text-rose-300">Erro ao carregar catálogo: {error.message}</p>
        ) : anuncios.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
            <Store className="mx-auto size-8 text-teal" />
            <h2 className="font-display mt-4 text-xl font-semibold text-cloud">
              Nenhuma oferta encontrada
            </h2>
            <p className="mt-2 text-sm text-cloud/70">
              Ajuste os filtros ou volte em breve — novas oportunidades entram todo dia.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {anuncios.map((a) => (
              <Link
                key={a.id}
                href={`/catalogo/${a.id}`}
                className="group rounded-2xl border border-border bg-card/60 overflow-hidden hover:border-teal/40 transition-colors"
              >
                <div className="relative aspect-[4/3] bg-gradient-to-br from-violet/15 via-ink to-teal/10 flex items-center justify-center">
                  {a.capa_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.capa_url} alt={a.titulo} className="h-full w-full object-cover" />
                  ) : (
                    <Store className="size-10 text-cloud/20" />
                  )}
                  {a.desconto_pct ? (
                    <span className="absolute top-3 left-3 rounded-full bg-magenta px-2.5 py-1 text-xs font-semibold text-accent-foreground glow-magenta">
                      -{Number(a.desconto_pct)}%
                    </span>
                  ) : null}
                  {a.destaque && (
                    <span className="absolute top-3 right-3 rounded-full border border-teal/40 bg-ink/70 px-2.5 py-1 text-[10px] uppercase tracking-widest text-teal">
                      Destaque
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-cloud/50">
                    <span>{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
                    {a.motivo && (
                      <>
                        <span className="opacity-40">·</span>
                        <span>{MOTIVO_LABEL[a.motivo] ?? a.motivo}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display mt-2 text-lg font-semibold text-cloud group-hover:text-teal transition-colors line-clamp-2">
                    {a.titulo}
                  </h3>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-mono text-xl tabular text-cloud">
                      {fmtBRL(a.preco)}
                    </span>
                    <span className="text-xs text-cloud/50">/ peça · mín. {a.qtd_minima}</span>
                  </div>
                  <div className="mt-4 flex items-center gap-1.5 text-xs text-cloud/60">
                    <MapPin className="size-3.5" />
                    {a.fornecedor_nome ?? "Fornecedor"}
                    {a.fornecedor_uf && ` · ${a.fornecedor_cidade ?? ""}/${a.fornecedor_uf}`}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8 text-xs text-cloud/50">
          <div className="flex items-center gap-2">
            <Logo size="sm" />
            <span>© {new Date().getFullYear()} Bigugiro</span>
          </div>
          <Link href="/" className="hover:text-cloud">Voltar ao início</Link>
        </div>
      </footer>
    </div>
  );
}
