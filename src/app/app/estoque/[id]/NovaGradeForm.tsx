"use client";

import { useActionState, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { criarGradeAction, type GradeState } from "@/app/actions/grade";

export function NovaGradeForm({ produtoId }: { produtoId: string }) {
  const [state, formAction, pending] = useActionState<GradeState, FormData>(
    criarGradeAction,
    {},
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && formRef.current) {
      formRef.current.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="produto_id" value={produtoId} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="cor">Cor</Label>
          <Input id="cor" name="cor" placeholder="Preto" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="tamanho">Tamanho</Label>
          <Input id="tamanho" name="tamanho" placeholder="M" />
        </div>
        <div className="flex flex-col gap-2 col-span-2">
          <Label htmlFor="codigo_barras">Cód. de barras</Label>
          <Input id="codigo_barras" name="codigo_barras" placeholder="opcional" />
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 items-end">
        <div className="flex flex-col gap-2">
          <Label htmlFor="saldo">Saldo inicial</Label>
          <Input
            id="saldo"
            name="saldo"
            type="number"
            min={0}
            defaultValue={0}
            inputMode="numeric"
          />
        </div>
        <div className="col-span-3 flex items-center gap-3">
          {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}
          {state?.ok && (
            <p className="text-sm text-teal">Grade adicionada.</p>
          )}
          <Button type="submit" disabled={pending} className="ml-auto">
            {pending ? "Salvando..." : "Adicionar grade"}
          </Button>
        </div>
      </div>
    </form>
  );
}
