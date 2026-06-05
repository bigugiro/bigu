import Link from "next/link";
import {
  Bell,
  CheckCheck,
  Layers,
  PackageCheck,
  PackageSearch,
  Receipt,
  Truck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  marcarLidaAction,
  marcarTodasLidasAction,
} from "@/app/actions/notificacoes";

export const metadata = { title: "Notificações · Bigu" };

interface Notif {
  id: string;
  tipo: string;
  titulo: string;
  body: string | null;
  href: string | null;
  lida: boolean;
  created_at: string;
}

const ICONE: Record<string, React.ReactNode> = {
  pedido_recebido: <Receipt className="size-5 text-teal" />,
  pedido_pago: <Receipt className="size-5 text-teal" />,
  pedido_enviado: <Truck className="size-5 text-violet" />,
  pedido_entregue: <PackageCheck className="size-5 text-teal" />,
  encalhe_detectado: <PackageSearch className="size-5 text-rose-300" />,
  sugestao: <Layers className="size-5 text-magenta" />,
};

export default async function NotificacoesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notificacoes")
    .select("id, tipo, titulo, body, href, lida, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const notifs = (data ?? []) as Notif[];
  const naoLidas = notifs.filter((n) => !n.lida).length;

  return (
    <div className="max-w-3xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-cloud/50">Avisos</p>
          <h1 className="font-display mt-1 text-3xl font-semibold tracking-tight text-cloud">
            Notificações
            {naoLidas > 0 && (
              <span className="ml-3 inline-flex items-center rounded-full border border-magenta/40 bg-magenta/10 px-2 py-0.5 text-xs uppercase tracking-widest text-magenta">
                {naoLidas} novas
              </span>
            )}
          </h1>
        </div>
        {naoLidas > 0 && (
          <form action={marcarTodasLidasAction}>
            <Button type="submit" variant="outline">
              <CheckCheck />
              Marcar todas como lidas
            </Button>
          </form>
        )}
      </div>

      {error ? (
        <p className="mt-8 text-rose-300">Erro: {error.message}</p>
      ) : notifs.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Bell className="mx-auto size-8 text-teal" />
          <p className="mt-4 text-sm text-cloud/70">
            Nada por aqui ainda. Avisos sobre pedidos e ofertas aparecem nesta
            tela.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-2">
          {notifs.map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 rounded-2xl border p-4 transition-colors ${
                n.lida
                  ? "border-border bg-card/30"
                  : "border-teal/30 bg-teal/5"
              }`}
            >
              <span className="size-10 shrink-0 rounded-xl bg-muted flex items-center justify-center">
                {ICONE[n.tipo] ?? <Bell className="size-5 text-cloud/70" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-cloud">{n.titulo}</p>
                  <span className="text-[11px] text-cloud/40">
                    {new Date(n.created_at).toLocaleString("pt-BR")}
                  </span>
                </div>
                {n.body && (
                  <p className="mt-0.5 text-sm text-cloud/70">{n.body}</p>
                )}
                <div className="mt-2 flex items-center gap-3">
                  {n.href && (
                    <Link
                      href={n.href}
                      className="text-xs text-teal hover:underline"
                    >
                      Abrir
                    </Link>
                  )}
                  {!n.lida && (
                    <form action={marcarLidaAction}>
                      <input type="hidden" name="id" value={n.id} />
                      <button
                        type="submit"
                        className="text-xs text-cloud/50 hover:text-cloud"
                      >
                        Marcar como lida
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
