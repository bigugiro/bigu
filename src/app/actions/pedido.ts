"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

type TransicaoRpc =
  | "simular_pagamento_pedido"
  | "marcar_em_separacao"
  | "marcar_enviado"
  | "marcar_entregue"
  | "cancelar_pedido";

async function transicionar(rpc: TransicaoRpc, pedidoId: string) {
  if (!pedidoId) {
    redirect(`/app/pedidos?erro=${encodeURIComponent("Pedido inválido.")}`);
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc(rpc, { p_pedido_id: pedidoId });
  if (error) {
    redirect(`/app/pedidos/${pedidoId}?erro=${encodeURIComponent(error.message)}`);
  }
  revalidatePath(`/app/pedidos/${pedidoId}`);
  revalidatePath("/app/pedidos");
  redirect(`/app/pedidos/${pedidoId}`);
}

export async function simularPagamentoAction(formData: FormData) {
  await transicionar("simular_pagamento_pedido", String(formData.get("pedido_id") ?? ""));
}

export async function marcarEmSeparacaoAction(formData: FormData) {
  await transicionar("marcar_em_separacao", String(formData.get("pedido_id") ?? ""));
}

export async function marcarEnviadoAction(formData: FormData) {
  await transicionar("marcar_enviado", String(formData.get("pedido_id") ?? ""));
}

export async function marcarEntregueAction(formData: FormData) {
  await transicionar("marcar_entregue", String(formData.get("pedido_id") ?? ""));
}

export async function cancelarPedidoAction(formData: FormData) {
  await transicionar("cancelar_pedido", String(formData.get("pedido_id") ?? ""));
}
