"use client";

import { useActionState } from "react";
import { Check, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  adicionarAoCarrinhoAction,
  type CarrinhoState,
} from "@/app/actions/carrinho";

export function AddToCart({
  anuncioId,
  qtdMinima,
}: {
  anuncioId: string;
  qtdMinima: number;
}) {
  const [state, formAction, pending] = useActionState<CarrinhoState, FormData>(
    adicionarAoCarrinhoAction,
    {},
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="anuncio_id" value={anuncioId} />
      <input
        type="number"
        name="qtd"
        min={qtdMinima}
        defaultValue={qtdMinima}
        className="h-9 w-16 rounded-lg border border-border bg-card/40 px-2 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Quantidade"
        onClick={(e) => e.stopPropagation()}
      />
      <Button type="submit" size="sm" disabled={pending} variant={state.ok ? "outline" : "default"}>
        {state.ok ? <Check /> : <ShoppingCart />}
        {pending ? "..." : state.ok ? "No carrinho" : "Adicionar"}
      </Button>
      {state.error && (
        <span className="text-xs text-rose-300">{state.error}</span>
      )}
    </form>
  );
}
