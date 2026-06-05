"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type EmpresaState = { error?: string };

function onlyDigits(s: string) {
  return s.replace(/\D+/g, "");
}

export async function criarEmpresaAction(
  _: EmpresaState,
  formData: FormData,
): Promise<EmpresaState> {
  const razao_social = String(formData.get("razao_social") ?? "").trim();
  const nome_fantasia =
    String(formData.get("nome_fantasia") ?? "").trim() || null;
  const cnpj = onlyDigits(String(formData.get("cnpj") ?? ""));
  const tipo = String(formData.get("tipo") ?? "comprador") as
    | "fornecedor"
    | "comprador"
    | "ambos";
  const cidade = String(formData.get("cidade") ?? "").trim() || null;
  const regiao_uf =
    String(formData.get("regiao_uf") ?? "").trim().toUpperCase() || null;

  if (!razao_social) return { error: "Informe a razão social." };
  if (cnpj && cnpj.length !== 14) return { error: "CNPJ deve ter 14 dígitos." };
  if (!["fornecedor", "comprador", "ambos"].includes(tipo)) {
    return { error: "Tipo inválido." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada. Entre novamente." };

  // Cria empresa + membro owner atomicamente (SECURITY DEFINER),
  // evitando o impasse de RLS no RETURNING do insert.
  const { error } = await supabase.rpc("criar_empresa_com_owner", {
    p_razao_social: razao_social,
    p_nome_fantasia: nome_fantasia,
    p_cnpj: cnpj || null,
    p_tipo: tipo,
    p_cidade: cidade,
    p_regiao_uf: regiao_uf,
  });
  if (error) return { error: error.message };

  revalidatePath("/app", "layout");
  redirect("/app");
}
