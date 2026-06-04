import "server-only";

import { createClient } from "@/lib/supabase/server";

export interface EmpresaAtiva {
  id: string;
  razao_social: string;
  nome_fantasia: string | null;
  papel: string;
}

/**
 * Retorna a primeira empresa do usuário autenticado.
 * (No futuro: cookie/preferência selecionando qual empresa está ativa.)
 */
export async function getEmpresaAtiva(): Promise<EmpresaAtiva | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("membros")
    .select("empresa_id, papel, empresas:empresa_id(id, razao_social, nome_fantasia)")
    .order("created_at", { ascending: true })
    .limit(1);

  if (!data || data.length === 0) return null;

  const row = data[0];
  const emp = (Array.isArray(row.empresas) ? row.empresas[0] : row.empresas) as
    | { id: string; razao_social: string; nome_fantasia: string | null }
    | null;
  if (!emp) return null;

  return {
    id: emp.id,
    razao_social: emp.razao_social,
    nome_fantasia: emp.nome_fantasia,
    papel: row.papel as string,
  };
}
