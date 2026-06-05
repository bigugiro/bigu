"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  salvarChavePixAction,
  type CarteiraState,
} from "@/app/actions/carteira";

export function ChavePixForm({
  defaultChave,
  defaultTipo,
}: {
  defaultChave: string;
  defaultTipo: string;
}) {
  const [state, formAction, pending] = useActionState<CarteiraState, FormData>(
    salvarChavePixAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-2">
      <div className="flex gap-2">
        <select
          name="pix_tipo"
          defaultValue={defaultTipo}
          className="h-9 rounded-lg border border-border bg-card/40 px-2 text-xs text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="cpf">CPF</option>
          <option value="cnpj">CNPJ</option>
          <option value="email">E-mail</option>
          <option value="celular">Celular</option>
          <option value="aleatoria">Aleatória</option>
        </select>
        <Input
          name="pix_chave"
          defaultValue={defaultChave}
          placeholder="Chave PIX"
          required
        />
      </div>
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "..." : defaultChave ? "Atualizar" : "Salvar"}
        </Button>
        {state.ok && <span className="text-xs text-teal">Salvo.</span>}
        {state.error && (
          <span className="text-xs text-rose-300">{state.error}</span>
        )}
      </div>
    </form>
  );
}
