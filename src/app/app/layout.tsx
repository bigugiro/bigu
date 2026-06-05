import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Bell,
  Boxes,
  Compass,
  Gauge,
  Layers,
  LogOut,
  PiggyBank,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Wallet,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Verifica empresa
  const { data: membros } = await supabase
    .from("membros")
    .select("empresa_id, papel, empresas:empresa_id(razao_social, nome_fantasia)")
    .limit(5);

  if (!membros || membros.length === 0) redirect("/onboarding");

  type EmpresaRel = { razao_social: string; nome_fantasia: string | null };
  const rel = membros[0]?.empresas as EmpresaRel | EmpresaRel[] | null;
  const empresa = Array.isArray(rel) ? rel[0] : rel;
  const empresaNome =
    empresa?.nome_fantasia ?? empresa?.razao_social ?? "Empresa";

  const { count: nNaoLidas } = await supabase
    .from("notificacoes")
    .select("*", { count: "exact", head: true })
    .eq("lida", false);

  return (
    <div className="reef-bg flex-1 flex">
      <aside className="hidden lg:flex w-64 flex-col border-r border-border bg-ink/70 backdrop-blur-md">
        <div className="px-6 py-5 border-b border-border">
          <Link href="/app"><Logo size={26} withWordmark /></Link>
        </div>
        <div className="px-6 py-4 border-b border-border">
          <p className="text-xs uppercase tracking-widest text-cloud/50">Empresa</p>
          <p className="mt-1 text-sm font-medium text-cloud truncate">{empresaNome}</p>
        </div>
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 text-sm">
          <NavItem href="/app" icon={<Compass className="size-4" />}>Visão geral</NavItem>
          <NavItem
            href="/app/notificacoes"
            icon={<Bell className="size-4" />}
            badge={nNaoLidas ?? 0}
          >
            Notificações
          </NavItem>
          <p className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-widest text-cloud/30">Vender</p>
          <NavItem href="/app/estoque" icon={<Boxes className="size-4" />}>Estoque</NavItem>
          <NavItem href="/app/anuncios" icon={<Tag className="size-4" />}>Anúncios</NavItem>
          <NavItem href="/app/combos" icon={<Layers className="size-4" />}>Combos</NavItem>
          <p className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-widest text-cloud/30">Comprar</p>
          <NavItem href="/app/mercado" icon={<Store className="size-4" />}>Mercado</NavItem>
          <NavItem href="/app/carrinho" icon={<ShoppingCart className="size-4" />}>Carrinho</NavItem>
          <NavItem href="/app/pedidos" icon={<Receipt className="size-4" />}>Pedidos</NavItem>
          <p className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-widest text-cloud/30">Gestão</p>
          <NavItem href="/app/liquidez" icon={<Gauge className="size-4" />}>Liquidez</NavItem>
          <NavItem href="/app/financeiro" icon={<Wallet className="size-4" />}>Financeiro</NavItem>
          <NavItem href="/app/carteira" icon={<PiggyBank className="size-4" />}>Carteira</NavItem>
          <NavItem href="/app/config" icon={<Settings className="size-4" />}>Configurações</NavItem>
        </nav>
        <form action={logoutAction} className="p-4 border-t border-border">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-cloud/70 hover:text-cloud hover:bg-muted"
          >
            <LogOut className="size-4" />
            Sair
          </button>
        </form>
      </aside>
      <main className="flex-1 px-6 py-10 md:px-10">{children}</main>
    </div>
  );
}

function NavItem({
  href,
  icon,
  badge,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-cloud/75 hover:bg-muted hover:text-cloud transition-colors"
    >
      {icon}
      <span className="flex-1">{children}</span>
      {badge && badge > 0 ? (
        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-magenta px-1.5 text-[10px] font-medium text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}
