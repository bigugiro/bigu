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
  const nome_fantasia = String(formData.get("nome_fantasia") ?? "").trim() || null;
  const cnpj = onlyDigits(String(formData.get("cnpj") ?? ""));
  const tipo = String(formData.get("tipo") ?? "comprador") as
    | "fornecedor"
    | "comprador"
    | "ambos";
  const cidade = String(formData.get("cidade") ?? "").trim() || null;
  const regiao_uf = String(formData.get("regiao_uf") ?? "").trim().toUpperCase() || null;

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

  // Garante registro em public.usuarios (trigger já cria, mas se falhou idempotente)
  const { data: usuarioRow, error: uerr } = await supabase
    .from("usuarios")
    .select("id")
    .eq("auth_uid", user.id)
    .maybeSingle();
  if (uerr) return { error: uerr.message };

  let usuarioId = usuarioRow?.id;
  if (!usuarioId) {
    const { data: inserted, error: ierr } = await supabase
      .from("usuarios")
      .insert({
        auth_uid: user.id,
        nome:
          (user.user_metadata?.nome as string | undefined) ??
          user.email?.split("@")[0] ??
          "Usuário",
        email: user.email!,
      })
      .select("id")
      .single();
    if (ierr) return { error: ierr.message };
    usuarioId = inserted.id;
  }

  // Cria empresa
  const { data: empresa, error: eerr } = await supabase
    .from("empresas")
    .insert({
      razao_social,
      nome_fantasia,
      cnpj: cnpj || null,
      tipo,
      cidade,
      regiao_uf,
      status: "ativa",
    })
    .select("id")
    .single();
  if (eerr) return { error: eerr.message };

  // Cria membro owner
  const { error: merr } = await supabase.from("membros").insert({
    empresa_id: empresa.id,
    usuario_id: usuarioId,
    papel: "owner",
    status: "ativo",
  });
  if (merr) return { error: merr.message };

  revalidatePath("/app", "layout");
  redirect("/app");
}
