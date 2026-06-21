"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Boxes,
  Compass,
  Gauge,
  Layers,
  LogOut,
  Menu,
  PiggyBank,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Wallet,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";

import { logoutAction } from "@/app/actions/auth";
import { Logo } from "@/components/brand/Logo";

interface Props {
  children: React.ReactNode;
  empresaNome: string;
  nNaoLidas: number;
}

const NAV_ITEMS = [
  { href: "/app", icon: "compass", label: "Visão geral" },
  { href: "/app/notificacoes", icon: "bell", label: "Notificações", badge: true },
  { href: "/app/estoque", icon: "boxes", label: "Estoque", group: "Vender" },
  { href: "/app/anuncios", icon: "tag", label: "Anúncios" },
  { href: "/app/combos", icon: "layers", label: "Combos" },
  { href: "/app/mercado", icon: "store", label: "Mercado", group: "Comprar" },
  { href: "/app/carrinho", icon: "cart", label: "Carrinho" },
  { href: "/app/pedidos", icon: "receipt", label: "Pedidos" },
  { href: "/app/liquidez", icon: "gauge", label: "Liquidez", group: "Gestão" },
  { href: "/app/financeiro", icon: "wallet", label: "Financeiro" },
  { href: "/app/carteira", icon: "piggy", label: "Carteira" },
  { href: "/app/config", icon: "settings", label: "Configurações" },
];

const BOTTOM_TABS = [
  { href: "/app", icon: "compass", label: "Início" },
  { href: "/app/mercado", icon: "store", label: "Mercado" },
  { href: "/app/pedidos", icon: "receipt", label: "Pedidos" },
  { href: "/app/notificacoes", icon: "bell", label: "Notif.", badge: true },
  { href: "/app/estoque", icon: "boxes", label: "Estoque" },
];

function Icon({ name, className }: { name: string; className?: string }) {
  const cls = className ?? "size-5";
  switch (name) {
    case "compass": return <Compass className={cls} />;
    case "bell": return <Bell className={cls} />;
    case "boxes": return <Boxes className={cls} />;
    case "tag": return <Tag className={cls} />;
    case "layers": return <Layers className={cls} />;
    case "store": return <Store className={cls} />;
    case "cart": return <ShoppingCart className={cls} />;
    case "receipt": return <Receipt className={cls} />;
    case "gauge": return <Gauge className={cls} />;
    case "wallet": return <Wallet className={cls} />;
    case "piggy": return <PiggyBank className={cls} />;
    case "settings": return <Settings className={cls} />;
    default: return null;
  }
}

export function AppShell({ children, empresaNome, nNaoLidas }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname.startsWith(href);

  return (
    <div className="reef-bg flex-1 flex flex-col lg:flex-row">

      {/* ── Sidebar desktop (lg+) ── */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-ink/70 backdrop-blur-md">
        <div className="px-6 py-5 border-b border-border">
          <Link href="/app"><Logo size="md" withWordmark /></Link>
        </div>
        <div className="px-6 py-4 border-b border-border">
          <p className="text-xs uppercase tracking-widest text-cloud/50">Empresa</p>
          <p className="mt-1 text-sm font-medium text-cloud truncate">{empresaNome}</p>
        </div>
        <nav className="flex-1 px-3 py-4 flex flex-col gap-1 text-sm overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <span key={item.href}>
              {item.group && (
                <p className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-widest text-cloud/30">
                  {item.group}
                </p>
              )}
              <SideNavLink href={item.href} icon={item.icon} badge={item.badge ? nNaoLidas : 0} active={isActive(item.href)}>
                {item.label}
              </SideNavLink>
            </span>
          ))}
        </nav>
        <form action={logoutAction} className="p-4 border-t border-border">
          <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-cloud/70 hover:text-cloud hover:bg-muted">
            <LogOut className="size-4" /> Sair
          </button>
        </form>
      </aside>

      {/* ── Header mobile (< lg) ── */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-ink/90 backdrop-blur-md border-b border-border">
        <Link href="/app"><Logo size="sm" withWordmark /></Link>
        <div className="flex items-center gap-1">
          <Link href="/app/notificacoes" className="relative p-2 rounded-lg text-cloud/70 hover:text-cloud hover:bg-muted">
            <Bell className="size-5" />
            {nNaoLidas > 0 && (
              <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-magenta" />
            )}
          </Link>
          <button
            onClick={() => setDrawerOpen(true)}
            className="p-2 rounded-lg text-cloud/70 hover:text-cloud hover:bg-muted"
            aria-label="Abrir menu"
          >
            <Menu className="size-6" />
          </button>
        </div>
      </header>

      {/* ── Drawer mobile ── */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-[100] flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-10 ml-auto w-72 max-w-[85vw] h-full flex flex-col shadow-2xl border-l border-border" style={{ backgroundColor: "#f8f9ff" }}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div>
                <p className="text-xs uppercase tracking-widest text-cloud/50">Empresa</p>
                <p className="text-sm font-semibold text-cloud truncate">{empresaNome}</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-lg text-cloud/70 hover:bg-muted">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 flex flex-col gap-1 text-sm overflow-y-auto">
              {NAV_ITEMS.map((item) => (
                <span key={item.href}>
                  {item.group && (
                    <p className="px-3 pt-3 pb-1 text-[10px] uppercase tracking-widest text-cloud/30">
                      {item.group}
                    </p>
                  )}
                  <SideNavLink href={item.href} icon={item.icon} badge={item.badge ? nNaoLidas : 0} active={isActive(item.href)}>
                    {item.label}
                  </SideNavLink>
                </span>
              ))}
            </nav>
            <form action={logoutAction} className="p-4 border-t border-border">
              <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-cloud/70 hover:text-cloud hover:bg-muted">
                <LogOut className="size-4" /> Sair
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Conteúdo ── */}
      <main className="flex-1 min-w-0 overflow-x-hidden px-4 py-6 md:px-8 md:py-10 pb-24 lg:pb-10">
        {children}
      </main>

      {/* ── Bottom tab bar (< lg) ── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex border-t border-border bg-ink/95 backdrop-blur-md pb-safe">
        {BOTTOM_TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition-colors ${
                active ? "text-teal" : "text-cloud/50"
              }`}
            >
              {active && <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-teal" />}
              <Icon name={tab.icon} className="size-6" />
              {tab.label}
              {tab.badge && nNaoLidas > 0 && (
                <span className="absolute top-2 left-[calc(50%+6px)] min-w-[1rem] rounded-full bg-magenta px-1 text-[9px] text-white text-center leading-4">
                  {nNaoLidas > 99 ? "99+" : nNaoLidas}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function SideNavLink({
  href, icon, badge, active, children,
}: {
  href: string; icon: string; badge?: number; active?: boolean; children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-colors ${
        active ? "bg-teal/10 text-teal" : "text-cloud/75 hover:bg-muted hover:text-cloud"
      }`}
    >
      <Icon name={icon} />
      <span className="flex-1">{children}</span>
      {badge && badge > 0 ? (
        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-magenta px-1.5 text-[10px] font-medium text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}
