"use client";

import { useActionState } from "react";
import { Banknote, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  solicitarSaqueAction,
  type CarteiraState,
} from "@/app/actions/carteira";
import { fmtBRL } from "@/lib/format";

export function SacarForm({ saldo, pixOk }: { saldo: number; pixOk: boolean }) {
  const [state, formAction, pending] = useActionState<CarteiraState, FormData>(
    solicitarSaqueAction,
    {},
  );

  if (!pixOk) {
    return (
      <p className="text-sm text-cloud/60">
        Cadastre uma chave PIX no card ao lado para liberar saques.
      </p>
    );
  }

  if (saldo <= 0) {
    return (
      <p className="text-sm text-cloud/60">
        Sem saldo disponível. Vendas entregues caem aqui automaticamente.
      </p>
    );
  }

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-3">
      <div>
        <Label htmlFor="valor">Valor (R$)</Label>
        <Input
          id="valor"
          name="valor"
          type="text"
          inputMode="decimal"
          required
          placeholder={fmtBRL(saldo).replace("R$", "").trim()}
        />
        <p className="mt-1 text-[11px] text-cloud/40">
          Disponível: {fmtBRL(saldo)}
        </p>
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="descricao">Descrição (opcional)</Label>
        <Input id="descricao" name="descricao" placeholder="Ex.: fluxo de caixa do mês" />
        <div className="mt-3 flex items-center gap-2">
          <Button type="submit" disabled={pending}>
            {state.ok ? <Check /> : <Banknote />}
            {pending ? "Solicitando..." : state.ok ? "Saque solicitado" : "Solicitar saque"}
          </Button>
          {state.error && (
            <span className="text-xs text-rose-300">{state.error}</span>
          )}
        </div>
      </div>
    </form>
  );
}
