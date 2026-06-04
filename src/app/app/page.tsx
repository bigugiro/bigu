import { CircleDashed, Sparkles } from "lucide-react";

import { createClient } from "@/lib/supabase/server";

export default async function AppHome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const nome =
    (user?.user_metadata?.nome as string | undefined) ??
    user?.email?.split("@")[0] ??
    "por aí";

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cloud/50">
        <Sparkles className="size-3.5 text-teal" />
        Bem-vindo
      </div>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-tight text-cloud">
        Oi, {nome.split(" ")[0]}.
      </h1>
      <p className="mt-3 text-cloud/70 max-w-xl">
        Sua conta está pronta. Os próximos módulos (catálogo, anúncios, liquidez
        e financeiro) entram em breve. Enquanto isso, configure sua empresa e
        prepare seu estoque para o lançamento.
      </p>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        <SoonCard
          title="Catálogo & estoque"
          body="Importação via planilha ou ERP. SKU, grades, mídias."
        />
        <SoonCard
          title="Anúncios"
          body="Avulsa, kit, lote, combo. Liquidação automática."
        />
        <SoonCard
          title="Liquidez"
          body="Score 0–100 por produto + alertas."
        />
      </div>
    </div>
  );
}

function SoonCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold text-cloud">{title}</h3>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet/40 bg-violet/10 px-2 py-0.5 text-[10px] uppercase tracking-widest text-violet">
          <CircleDashed className="size-3" />
          em breve
        </span>
      </div>
      <p className="mt-3 text-sm text-cloud/70 leading-relaxed">{body}</p>
    </div>
  );
}
