"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signupAction, type AuthState } from "@/app/actions/auth";

export function SignupForm({ tipoSugerido }: { tipoSugerido?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signupAction,
    {},
  );

  if (state?.ok) {
    return (
      <div className="mt-8 rounded-xl border border-teal/40 bg-teal/10 p-6 text-cloud">
        <h2 className="font-display text-xl font-semibold">Confira seu e-mail</h2>
        <p className="mt-2 text-sm text-cloud/80">
          Enviamos um link de confirmação. Clique nele para ativar sua conta e
          continuar o cadastro da empresa.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      {tipoSugerido && (
        <input type="hidden" name="tipo_sugerido" value={tipoSugerido} />
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="nome">Seu nome</Label>
        <Input id="nome" name="nome" autoComplete="name" required />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="voce@empresa.com.br"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <p className="text-xs text-cloud/50">Mínimo 8 caracteres.</p>
      </div>

      {state?.error && <p className="text-sm text-rose-300">{state.error}</p>}

      <Button type="submit" disabled={pending} size="lg">
        {pending ? "Criando..." : "Criar conta grátis"}
      </Button>

      <p className="text-xs text-cloud/50">
        Ao continuar, você concorda com os Termos e a Política de Privacidade
        da Bigu.
      </p>
    </form>
  );
}
