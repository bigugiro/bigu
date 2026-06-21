import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CircleDashed,
  Compass,
  Gauge,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/Logo";
import { LandingMobileMenu } from "@/components/LandingMobileMenu";

export default function Home() {
  return (
    <div className="reef-bg flex-1">
      {/* Nav */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-ink/70 border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" aria-label="Bigugiro">
            <Logo size="md" withWordmark />
          </Link>
          <nav className="hidden gap-8 text-sm text-cloud/70 md:flex">
            <Link href="/catalogo" className="hover:text-cloud">Catálogo</Link>
            <a href="#para-quem" className="hover:text-cloud">Para quem é</a>
            <a href="#indice" className="hover:text-cloud">Índice de Liquidez</a>
            <a href="#como-funciona" className="hover:text-cloud">Como funciona</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden md:block">
              <Button variant="ghost" size="sm">Entrar</Button>
            </Link>
            <Link href="/signup" className="hidden md:block">
              <Button size="sm">
                Começar grátis
                <ArrowRight />
              </Button>
            </Link>
            <LandingMobileMenu />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
        <div className="flex flex-col items-start gap-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-cloud/80">
            <Sparkles className="size-3.5 text-teal" />
            Plataforma Nacional de Giro de Estoque da Moda
          </span>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold leading-[0.95] tracking-tight text-cloud">
            Estoque parado vira{" "}
            <span className="text-teal">caixa</span>.
            <br />
            Oportunidade vira{" "}
            <span className="text-magenta">giro</span>.
          </h1>

          <p className="max-w-2xl text-lg leading-relaxed text-cloud/80">
            Bigugiro conecta atacadistas com excesso de coleção a varejistas
            buscando margem. ERP gratuito, inteligência de giro proprietária e
            checkout PIX com split — tudo em um só lugar.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link href="/signup">
              <Button size="lg">
                Quero girar meu estoque
                <ArrowRight />
              </Button>
            </Link>
            <Link href="/catalogo">
              <Button size="lg" variant="outline">
                Ver catálogo de ofertas
              </Button>
            </Link>
          </div>

          <p className="text-xs text-cloud/50">
            Grátis para começar · Sem cartão · Setup em &lt; 5 min
          </p>
        </div>
      </section>

      {/* Para quem */}
      <section id="para-quem" className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-cloud mb-12">
          Para os dois lados da prateleira
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <FeatureCard
            icon={<TrendingDown className="text-teal" />}
            kicker="Fornecedor"
            title="Liquide o que está parado"
            body="Identifique ponta de grade, sobra de coleção e excesso. Suba anúncios em segundos e venda para varejistas verificados — com cobrança via PIX e split automático."
          />
          <FeatureCard
            icon={<Wallet className="text-magenta" />}
            kicker="Varejista"
            title="Compre coleção certa, com margem"
            body="Acesse coleções recentes e ponta de grade com preço de oportunidade. Combine pedidos entre fornecedores no mesmo frete consolidado."
          />
        </div>
      </section>

      {/* Índice */}
      <section id="indice" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="rounded-3xl border border-border bg-card/50 backdrop-blur-sm p-10 md:p-14">
          <div className="flex flex-col lg:flex-row gap-10 items-start">
            <div className="flex-1">
              <span className="text-xs uppercase tracking-widest text-violet">
                Diferencial proprietário
              </span>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-cloud">
                Índice de Liquidez de Estoque
              </h2>
              <p className="mt-5 text-cloud/80 leading-relaxed">
                Cada produto recebe um <span className="tabular text-teal">score 0–100</span>{" "}
                cruzando dias parado, giro recente, margem e sazonalidade.
                Abaixo de 40, Bigugiro sugere automaticamente uma campanha de
                liquidação. Você não adivinha mais o quê liquidar — você sabe.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Pill color="teal">Normal · 70-100</Pill>
                <Pill color="amber">Atenção · 40-69</Pill>
                <Pill color="magenta">Encalhado · 20-39</Pill>
                <Pill color="red">Crítico · 0-19</Pill>
              </div>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-4 w-full">
              <ScoreCard label="Vestido midi" score={82} status="Normal" tone="teal" />
              <ScoreCard label="Calça wide" score={47} status="Atenção" tone="amber" />
              <ScoreCard label="Blusa cropped" score={31} status="Encalhado" tone="magenta" />
              <ScoreCard label="Saia plissada" score={14} status="Crítico" tone="red" />
            </div>
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-cloud mb-12">
          Como funciona
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          <StepCard
            n="01"
            icon={<Boxes />}
            title="Cadastre sua empresa"
            body="CNPJ, papéis (fornecedor/comprador/ambos), endereços. Setup em minutos."
          />
          <StepCard
            n="02"
            icon={<Gauge />}
            title="Suba seu estoque"
            body="Importe via ERP, planilha ou cadastre manualmente. Bigugiro calcula o Índice de Liquidez."
          />
          <StepCard
            n="03"
            icon={<Compass />}
            title="Venda ou compre com inteligência"
            body="Recomendações personalizadas, checkout PIX com split e frete consolidado."
          />
        </div>
      </section>

      {/* CTA final */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <div className="rounded-3xl border border-border glow-teal bg-gradient-to-br from-teal/10 via-violet/10 to-magenta/10 p-10 md:p-14 text-center">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-cloud">
            Pronto pra girar?
          </h2>
          <p className="mt-4 text-cloud/80 max-w-xl mx-auto">
            Crie sua conta grátis. Os primeiros parceiros entram no programa
            beta com taxa zero por 90 dias.
          </p>
          <div className="mt-8 flex justify-center">
            <Link href="/signup">
              <Button size="lg">
                Começar agora
                <ArrowRight />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8 text-xs text-cloud/50">
          <div className="flex items-center gap-2">
            <Logo size="sm" />
            <span>© {new Date().getFullYear()} Bigugiro</span>
          </div>
          <div className="flex gap-6">
            <Link href="/login">Entrar</Link>
            <Link href="/signup">Criar conta</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  kicker,
  title,
  body,
}: {
  icon: React.ReactNode;
  kicker: string;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 backdrop-blur-sm p-8">
      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-cloud/60">
        <span className="size-9 rounded-lg bg-muted flex items-center justify-center">
          {icon}
        </span>
        {kicker}
      </div>
      <h3 className="font-display mt-5 text-2xl font-semibold text-cloud">{title}</h3>
      <p className="mt-3 text-cloud/75 leading-relaxed">{body}</p>
    </div>
  );
}

function StepCard({
  n,
  icon,
  title,
  body,
}: {
  n: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-7">
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm text-violet">{n}</span>
        <span className="text-teal">{icon}</span>
      </div>
      <h3 className="font-display mt-6 text-xl font-semibold text-cloud">{title}</h3>
      <p className="mt-2 text-sm text-cloud/70 leading-relaxed">{body}</p>
    </div>
  );
}

function Pill({
  color,
  children,
}: {
  color: "teal" | "amber" | "magenta" | "red";
  children: React.ReactNode;
}) {
  const tones: Record<typeof color, string> = {
    teal: "border-teal/40 text-teal bg-teal/10",
    amber: "border-amber-400/40 text-amber-300 bg-amber-400/10",
    magenta: "border-magenta/40 text-magenta bg-magenta/10",
    red: "border-rose-500/40 text-rose-300 bg-rose-500/10",
  };
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${tones[color]}`}
    >
      <CircleDashed className="size-3" />
      {children}
    </span>
  );
}

function ScoreCard({
  label,
  score,
  status,
  tone,
}: {
  label: string;
  score: number;
  status: string;
  tone: "teal" | "amber" | "magenta" | "red";
}) {
  const toneColor: Record<typeof tone, string> = {
    teal: "text-teal",
    amber: "text-amber-300",
    magenta: "text-magenta",
    red: "text-rose-300",
  };
  const ringColor: Record<typeof tone, string> = {
    teal: "stroke-teal",
    amber: "stroke-amber-300",
    magenta: "stroke-magenta",
    red: "stroke-rose-300",
  };
  const circumference = 2 * Math.PI * 22;
  const offset = circumference * (1 - score / 100);
  return (
    <div className="rounded-2xl border border-border bg-ink/60 p-5 flex flex-col items-center text-center">
      <div className="relative">
        <svg width={64} height={64} viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="22" strokeWidth="4" fill="none" className="stroke-white/10" />
          <circle
            cx="28"
            cy="28"
            r="22"
            strokeWidth="4"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 28 28)"
            className={ringColor[tone]}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono text-base tabular ${toneColor[tone]}`}
        >
          {score}
        </span>
      </div>
      <p className="mt-3 text-sm text-cloud">{label}</p>
      <p className={`text-[10px] uppercase tracking-widest ${toneColor[tone]}`}>{status}</p>
    </div>
  );
}
