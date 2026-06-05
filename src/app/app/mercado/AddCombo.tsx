"use client";

import { useActionState } from "react";
import { Check, Layers } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  adicionarComboAoCarrinhoAction,
  type ComboState,
} from "@/app/actions/combo";

export function AddCombo({ comboId }: { comboId: string }) {
  const [state, formAction, pending] = useActionState<ComboState, FormData>(
    adicionarComboAoCarrinhoAction,
    {},
  );
  return (
    <form action={formAction}>
      <input type="hidden" name="combo_id" value={comboId} />
      <Button
        type="submit"
        size="sm"
        disabled={pending}
        variant={state.ok ? "outline" : "default"}
      >
        {state.ok ? <Check /> : <Layers />}
        {pending ? "..." : state.ok ? "No carrinho" : "Adicionar combo"}
      </Button>
      {state.error && (
        <span className="ml-2 text-xs text-rose-300">{state.error}</span>
      )}
    </form>
  );
}
