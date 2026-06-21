"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { criarProdutoAction, type ProdutoState } from "@/app/actions/produto";

export function NovoProdutoForm() {
  const [state, formAction, pending] = useActionState<ProdutoState, FormData>(
    criarProdutoAction,
    {},
  );

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" name="sku" required placeholder="VEST-001" />
        </div>
        <div className="sm:col-span-2 flex flex-col gap-2">
          <Label htmlFor="titulo">Título</Label>
          <Input id="titulo" name="titulo" required placeholder="Vestido midi viscose" />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="descricao">Descrição</Label>
        <textarea
          id="descricao"
          name="descricao"
          rows={3}
          className="rounded-lg border border-border bg-card/40 px-3 py-2 text-sm text-cloud placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Detalhes, composição, observações..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="genero">Gênero</Label>
          <select
            id="genero"
            name="genero"
            defaultValue=""
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">—</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
            <option value="unissex">Unissex</option>
            <option value="infantil">Infantil</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="preco_custo">Custo (R$)</Label>
          <Input
            id="preco_custo"
            name="preco_custo"
            inputMode="decimal"
            placeholder="0,00"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="preco_tabela">Tabela (R$)</Label>
          <Input
            id="preco_tabela"
            name="preco_tabela"
            inputMode="decimal"
            placeholder="0,00"
          />
        </div>
      </div>

      {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}

      <div>
        <Button type="submit" disabled={pending} size="lg">
          {pending ? "Salvando..." : "Cadastrar produto"}
        </Button>
      </div>
    </form>
  );
}
