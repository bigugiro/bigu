"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  criarAnuncioAction,
  type AnuncioState,
} from "@/app/actions/anuncio";

interface Produto {
  id: string;
  sku: string;
  titulo: string;
}

export function NovoAnuncioForm({ produtos }: { produtos: Produto[] }) {
  const [state, formAction, pending] = useActionState<AnuncioState, FormData>(
    criarAnuncioAction,
    {},
  );

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="produto_id">Produto</Label>
        <select
          id="produto_id"
          name="produto_id"
          required
          defaultValue=""
          className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="" disabled>Selecione...</option>
          {produtos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.sku} — {p.titulo}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="titulo">Título do anúncio</Label>
        <Input
          id="titulo"
          name="titulo"
          required
          placeholder="Ex.: Ponta de coleção verão"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="descricao">Descrição</Label>
        <textarea
          id="descricao"
          name="descricao"
          rows={3}
          className="rounded-lg border border-border bg-card/40 px-3 py-2 text-sm text-cloud placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="tipo">Tipo</Label>
          <select
            id="tipo"
            name="tipo"
            defaultValue="avulsa"
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="avulsa">Avulsa</option>
            <option value="kit">Kit</option>
            <option value="lote">Lote</option>
            <option value="combo">Combo</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="motivo">Motivo</Label>
          <select
            id="motivo"
            name="motivo"
            defaultValue=""
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">—</option>
            <option value="ponta_grade">Ponta de grade</option>
            <option value="sobra_colecao">Sobra de coleção</option>
            <option value="excesso">Excesso</option>
            <option value="devolucao">Devolução</option>
            <option value="lancamento">Lançamento</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="preco">Preço (R$)</Label>
          <Input
            id="preco"
            name="preco"
            inputMode="decimal"
            required
            placeholder="0,00"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="qtd_minima">Qtd. mínima</Label>
          <Input
            id="qtd_minima"
            name="qtd_minima"
            type="number"
            min={1}
            defaultValue={1}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="qtd_disponivel">Qtd. disponível</Label>
          <Input
            id="qtd_disponivel"
            name="qtd_disponivel"
            type="number"
            min={0}
            defaultValue={0}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 max-w-xs">
        <Label htmlFor="desconto_pct">Desconto (%)</Label>
        <Input
          id="desconto_pct"
          name="desconto_pct"
          inputMode="decimal"
          placeholder="opcional"
        />
      </div>

      {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}

      <div>
        <Button type="submit" disabled={pending} size="lg">
          {pending ? "Salvando..." : "Salvar como rascunho"}
        </Button>
      </div>
    </form>
  );
}
