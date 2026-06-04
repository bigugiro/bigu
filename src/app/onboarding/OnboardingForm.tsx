"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { criarEmpresaAction, type EmpresaState } from "@/app/actions/empresa";

const UFS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB",
  "PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO",
];

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState<EmpresaState, FormData>(
    criarEmpresaAction,
    {},
  );

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="razao_social">Razão social</Label>
        <Input id="razao_social" name="razao_social" required />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="nome_fantasia">Nome fantasia</Label>
        <Input id="nome_fantasia" name="nome_fantasia" />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="cnpj">CNPJ</Label>
        <Input id="cnpj" name="cnpj" inputMode="numeric" placeholder="00.000.000/0000-00" />
        <p className="text-xs text-cloud/50">Opcional agora — pode preencher depois.</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label>Como você usa a Bigu?</Label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { v: "fornecedor", l: "Fornecedor" },
            { v: "comprador", l: "Comprador" },
            { v: "ambos", l: "Ambos" },
          ].map((opt, i) => (
            <label
              key={opt.v}
              className="cursor-pointer rounded-lg border border-border bg-card/40 p-3 text-center text-sm text-cloud has-[input:checked]:border-teal has-[input:checked]:bg-teal/10 has-[input:checked]:text-teal"
            >
              <input
                type="radio"
                name="tipo"
                value={opt.v}
                defaultChecked={i === 1}
                className="sr-only"
              />
              {opt.l}
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2 flex flex-col gap-2">
          <Label htmlFor="cidade">Cidade</Label>
          <Input id="cidade" name="cidade" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="regiao_uf">UF</Label>
          <select
            id="regiao_uf"
            name="regiao_uf"
            className="h-11 rounded-lg border border-border bg-card/40 px-3 text-sm text-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            defaultValue=""
          >
            <option value="" disabled>UF</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>{uf}</option>
            ))}
          </select>
        </div>
      </div>

      {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}

      <Button type="submit" disabled={pending} size="lg">
        {pending ? "Salvando..." : "Concluir cadastro"}
      </Button>
    </form>
  );
}
