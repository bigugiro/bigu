import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck, Store } from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { fmtBRL, MOTIVO_LABEL, TIPO_LABEL } from "@/lib/format";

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
  capa_url: string | null;
  fornecedor_nome: string | null;
  fornecedor_cidade: string | null;
  fornecedor_uf: string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("anuncios_publicos")
    .select("titulo")
    .eq("id", id)
    .maybeSingle();
  return { title: data?.titulo ? `${data.titulo} · Bigu` : "Anúncio · Bigu" };
}

export default async function AnuncioPublicoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("anuncios_publicos")
    .select(
      "id, tipo, titulo, descricao, preco, desconto_pct, qtd_minima, qtd_disponivel, motivo, capa_url, fornecedor_nome, fornecedor_cidade, fornecedor_uf",
    )
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();
  const a = data as AnuncioPublico;

  const precoComDesconto = a.desconto_pct
    ? a.preco * (1 - Number(a.desconto_pct) / 100)
    : null;

  return (
    <div className="reef-bg flex-1">
      <header className="sticky top-0 z-30 backdrop-blur-md bg-ink/70 border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="Bigugiro">
            <Logo size="md" withWordmark />
          </Link>
          <Link href="/signup">
            <Button size="sm">Criar conta para negociar</Button>
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link
          href="/catalogo"
          className="inline-flex items-center gap-1.5 text-sm text-cloud/60 hover:text-cloud"
        >
          <ArrowLeft className="size-4" />
          Voltar ao catálogo
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          {/* Mídia */}
          <div className="relative aspect-square rounded-3xl border border-border overflow-hidden bg-gradient-to-br from-violet/15 via-ink to-teal/10 flex items-center justify-center">
            {a.capa_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.capa_url} alt={a.titulo} className="h-full w-full object-cover" />
            ) : (
              <Store className="size-16 text-cloud/15" />
            )}
          </div>

          {/* Info */}
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-cloud/50">
              <span>{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
              {a.motivo && (
                <>
                  <span className="opacity-40">·</span>
                  <span>{MOTIVO_LABEL[a.motivo] ?? a.motivo}</span>
                </>
              )}
            </div>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-cloud">
              {a.titulo}
            </h1>

            <div className="mt-5 flex items-end gap-3">
              {precoComDesconto != null ? (
                <>
                  <span className="font-mono text-3xl tabular text-teal">
                    {fmtBRL(precoComDesconto)}
                  </span>
                  <span className="font-mono text-lg tabular text-cloud/40 line-through">
                    {fmtBRL(a.preco)}
                  </span>
                  <span className="rounded-full bg-magenta px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                    -{Number(a.desconto_pct)}%
                  </span>
                </>
              ) : (
                <span className="font-mono text-3xl tabular text-cloud">
                  {fmtBRL(a.preco)}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-cloud/50">
              por peça · pedido mínimo {a.qtd_minima} · {a.qtd_disponivel} disponíveis
            </p>

            {a.descricao && (
              <p className="mt-6 text-cloud/80 leading-relaxed">{a.descricao}</p>
            )}

            <div className="mt-8 rounded-2xl border border-border bg-card/50 p-5">
              <div className="flex items-center gap-2 text-cloud">
                <Store className="size-4 text-teal" />
                <span className="font-medium">{a.fornecedor_nome ?? "Fornecedor verificado"}</span>
              </div>
              {(a.fornecedor_cidade || a.fornecedor_uf) && (
                <div className="mt-2 flex items-center gap-1.5 text-sm text-cloud/60">
                  <MapPin className="size-3.5" />
                  {a.fornecedor_cidade}
                  {a.fornecedor_uf && `/${a.fornecedor_uf}`}
                </div>
              )}
              <div className="mt-3 flex items-center gap-1.5 text-xs text-teal">
                <ShieldCheck className="size-3.5" />
                Fornecedor com cadastro ativo no Bigugiro
              </div>
            </div>

            <div className="mt-8">
              <Link href="/signup">
                <Button size="lg" className="w-full sm:w-auto">
                  Criar conta para comprar
                </Button>
              </Link>
              <p className="mt-2 text-xs text-cloud/50">
                Negociação, carrinho e checkout PIX disponíveis após o cadastro.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
