"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  criarLancamentoAction,
  type FinanceiroState,
} from "@/app/actions/financeiro";

export function NovoLancamentoForm() {
  const [state, formAction, pending] = useActionState<FinanceiroState, FormData>(
    criarLancamentoAction,
    {},
  );

  const hoje = new Date().toISOString().slice(0, 10);

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-2xl border border-border bg-card/60 p-5 sm:grid-cols-2"
    >
      <div className="sm:col-span-2 flex items-center gap-2">
        <Plus className="size-4 text-teal" />
        <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-cloud/70">
          Novo lançamento
        </h3>
      </div>

      <div>
        <Label htmlFor="tipo">Tipo</Label>
        <select
          id="tipo"
          name="tipo"
          defaultValue="receita"
          className="mt-1.5 h-9 w-full rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="receita">Receita</option>
          <option value="despesa">Despesa</option>
        </select>
      </div>

      <div>
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          name="status"
          defaultValue="previsto"
          className="mt-1.5 h-9 w-full rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="previsto">Previsto</option>
          <option value="pago">Pago</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="descricao">Descrição</Label>
        <Input
          id="descricao"
          name="descricao"
          required
          placeholder="Ex.: aluguel de junho"
        />
      </div>

      <div>
        <Label htmlFor="valor">Valor (R$)</Label>
        <Input
          id="valor"
          name="valor"
          type="text"
          inputMode="decimal"
          required
          placeholder="0,00"
        />
      </div>

      <div>
        <Label htmlFor="data_competencia">Competência</Label>
        <Input
          id="data_competencia"
          name="data_competencia"
          type="date"
          defaultValue={hoje}
        />
      </div>

      <div className="sm:col-span-2 flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando..." : "Adicionar"}
        </Button>
        {state.ok && <span className="text-xs text-teal">Lançado.</span>}
        {state.error && (
          <span className="text-xs text-rose-300">{state.error}</span>
        )}
      </div>
    </form>
  );
}
