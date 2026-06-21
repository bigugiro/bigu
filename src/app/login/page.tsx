import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Entrar · Bigu" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <div className="reef-bg flex-1 flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex">
          <Logo size="md" withWordmark />
        </Link>
        <h1 className="font-display mt-10 text-3xl font-semibold tracking-tight text-cloud">
          Entrar no Bigugiro
        </h1>
        <p className="mt-2 text-sm text-cloud/70">
          Acesse sua conta para gerenciar estoque, anúncios e pedidos.
        </p>

        {error && (
          <div className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
            Não foi possível confirmar seu link. Tente novamente.
          </div>
        )}

        <LoginForm next={next ?? "/app"} />

        <p className="mt-8 text-sm text-cloud/70">
          Ainda não tem conta?{" "}
          <Link href="/signup" className="text-teal hover:underline">
            Criar conta grátis
          </Link>
        </p>
      </div>
    </div>
  );
}
