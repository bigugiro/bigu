import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "./AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membros } = await supabase
    .from("membros")
    .select("empresa_id, papel, empresas:empresa_id(razao_social, nome_fantasia)")
    .limit(5);

  if (!membros || membros.length === 0) redirect("/onboarding");

  type EmpresaRel = { razao_social: string; nome_fantasia: string | null };
  const rel = membros[0]?.empresas as EmpresaRel | EmpresaRel[] | null;
  const empresa = Array.isArray(rel) ? rel[0] : rel;
  const empresaNome = empresa?.nome_fantasia ?? empresa?.razao_social ?? "Empresa";

  const { count: nNaoLidas } = await supabase
    .from("notificacoes")
    .select("*", { count: "exact", head: true })
    .eq("lida", false);

  return (
    <AppShell empresaNome={empresaNome} nNaoLidas={nNaoLidas ?? 0}>
      {children}
    </AppShell>
  );
}
